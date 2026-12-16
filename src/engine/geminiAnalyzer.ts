import { RADTECH_AI_PROMPT } from '../skill/radtechSkill';
import type {
  CutSegment,
  OverlayItem,
  OverlayKind,
  RadCutProject,
  RadTechSpecs,
  StudyAsset,
  SubtitleCue,
  TechSpecFieldKey,
} from '../types/project';
import { extractCompactWavForGemini } from './silenceDetector';

export interface GeminiAnalysisProgress {
  stage: string;
  percent: number;
}

interface RawStoryboardPayload {
  specs?: Partial<RadTechSpecs>;
  segments?: Array<{
    start?: number;
    end?: number;
    keep?: boolean;
    label?: string;
    kind?: 'speech' | 'silence' | 'offtopic';
  }>;
  overlays?: Array<{
    kind?: OverlayKind;
    startTime?: number;
    endTime?: number;
    title?: string;
    body?: string;
    badgeText?: string;
    assetIndex?: number | null;
    pinX?: number | null;
    pinY?: number | null;
    highlightField?: TechSpecFieldKey | null;
  }>;
  subtitles?: Array<{
    startTime?: number;
    endTime?: number;
    text?: string;
    keywords?: string[];
  }>;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('แปลงไฟล์เป็น Base64 ไม่สำเร็จ'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

function dataUrlToInlinePart(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

async function uploadAudioToGeminiFilesApi(
  wavBlob: Blob,
  apiKey: string,
  displayName: string
): Promise<string> {
  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: {
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(wavBlob.size),
        'X-Goog-Upload-Header-Content-Type': 'audio/wav',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ file: { display_name: displayName } }),
    }
  );

  if (!startRes.ok) {
    const msg = await startRes.text();
    throw new Error(`อัปโหลดเสียงเข้า Gemini ไม่สำเร็จ (${startRes.status}): ${msg}`);
  }

  const uploadUrl = startRes.headers.get('X-Goog-Upload-URL');
  if (!uploadUrl) {
    throw new Error('Gemini ไม่ส่ง URL สำหรับอัปโหลดเสียงกลับมา');
  }

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Length': String(wavBlob.size),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize',
    },
    body: wavBlob,
  });

  if (!uploadRes.ok) {
    const msg = await uploadRes.text();
    throw new Error(`ส่งไฟล์เสียงไม่สำเร็จ (${uploadRes.status}): ${msg}`);
  }

  const uploaded = (await uploadRes.json()) as { file?: { uri?: string; name?: string; state?: string } };
  const fileUri = uploaded.file?.uri;
  if (!fileUri) {
    throw new Error('ไม่ได้รับ File URI จาก Gemini');
  }
  return fileUri;
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function normalizeSegments(
  rawSegments: RawStoryboardPayload['segments'],
  videoDuration: number
): CutSegment[] {
  const duration = Math.max(0.5, videoDuration || 20);
  if (!Array.isArray(rawSegments) || rawSegments.length === 0) {
    return [
      {
        id: 'seg-ai-1',
        start: 0,
        end: Number(duration.toFixed(2)),
        keep: true,
        label: 'คลิปทั้งหมด',
        kind: 'speech',
      },
    ];
  }

  const cleaned = rawSegments
    .map((seg, idx) => {
      const s = Math.max(0, Math.min(duration, Number(seg.start ?? 0)));
      const e = Math.max(s, Math.min(duration, Number(seg.end ?? duration)));
      return {
        id: `seg-ai-${idx + 1}`,
        start: Number(s.toFixed(2)),
        end: Number(e.toFixed(2)),
        keep: seg.keep !== false,
        label: String(seg.label || (seg.keep === false ? 'ช่วงตัดออก' : `ช่วงสอนที่ ${idx + 1}`)),
        kind: seg.kind || (seg.keep === false ? 'silence' : 'speech'),
      } satisfies CutSegment;
    })
    .filter((seg) => seg.end - seg.start >= 0.2)
    .sort((a, b) => a.start - b.start);

  if (cleaned.length === 0) {
    return [
      {
        id: 'seg-ai-1',
        start: 0,
        end: Number(duration.toFixed(2)),
        keep: true,
        label: 'คลิปทั้งหมด',
        kind: 'speech',
      },
    ];
  }

  // Ensure full coverage from 0 to duration without overlap
  const normalized: CutSegment[] = [];
  let cursor = 0;
  for (const seg of cleaned) {
    const start = Math.max(cursor, seg.start);
    if (start - cursor > 0.35) {
      normalized.push({
        id: `seg-gap-${normalized.length + 1}`,
        start: Number(cursor.toFixed(2)),
        end: Number(start.toFixed(2)),
        keep: false,
        label: 'ช่วงรอยต่อที่ถูกตัด',
        kind: 'silence',
      });
    }
    if (seg.end > start + 0.15) {
      normalized.push({
        ...seg,
        start: Number(start.toFixed(2)),
        end: Number(seg.end.toFixed(2)),
      });
      cursor = seg.end;
    }
  }
  if (duration - cursor > 0.35) {
    normalized.push({
      id: `seg-tail-${normalized.length + 1}`,
      start: Number(cursor.toFixed(2)),
      end: Number(duration.toFixed(2)),
      keep: false,
      label: 'ช่วงท้ายคลิป',
      kind: 'silence',
    });
  } else if (normalized.length > 0) {
    normalized[normalized.length - 1].end = Number(duration.toFixed(2));
  }

  return normalized;
}

export function applyStoryboardJsonToProject(
  rawJsonText: string,
  project: RadCutProject
): RadCutProject {
  const parsed = JSON.parse(stripJsonFence(rawJsonText)) as RawStoryboardPayload;
  const duration = Math.max(1, project.videoDuration || 60);

  const specs: RadTechSpecs = {
    projectionName: parsed.specs?.projectionName?.trim() || project.specs.projectionName,
    thaiTitle: parsed.specs?.thaiTitle?.trim() || project.specs.thaiTitle,
    region: parsed.specs?.region?.trim() || project.specs.region,
    kvp: parsed.specs?.kvp?.trim() || project.specs.kvp,
    mas: parsed.specs?.mas?.trim() || project.specs.mas,
    sid: parsed.specs?.sid?.trim() || project.specs.sid,
    cr: parsed.specs?.cr?.trim() || project.specs.cr,
    irSize: parsed.specs?.irSize?.trim() || project.specs.irSize,
    grid: parsed.specs?.grid?.trim() || project.specs.grid,
    respiration: parsed.specs?.respiration?.trim() || project.specs.respiration,
    positioningNotes:
      Array.isArray(parsed.specs?.positioningNotes) && parsed.specs.positioningNotes.length > 0
        ? parsed.specs.positioningNotes.map((n) => String(n)).slice(0, 5)
        : project.specs.positioningNotes,
  };

  const segments = parsed.segments
    ? normalizeSegments(parsed.segments, duration)
    : project.segments;

  const validKinds = new Set<OverlayKind>(['referenceImage', 'techSpec', 'keyPoint', 'caution']);
  const overlays: OverlayItem[] = Array.isArray(parsed.overlays)
    ? parsed.overlays
        .map((ov, idx): OverlayItem => {
          const kind: OverlayKind = ov.kind && validKinds.has(ov.kind) ? ov.kind : 'keyPoint';
          const startTime = Math.max(0, Math.min(duration - 0.5, Number(ov.startTime ?? 0)));
          const endTime = Math.max(startTime + 1.0, Math.min(duration, Number(ov.endTime ?? startTime + 4)));
          const assetIndex = typeof ov.assetIndex === 'number' ? ov.assetIndex : -1;
          const matchedAsset: StudyAsset | undefined =
            assetIndex >= 0 && assetIndex < project.assets.length
              ? project.assets[assetIndex]
              : kind === 'referenceImage'
              ? project.assets[0]
              : undefined;

          return {
            id: `ov-ai-${Date.now()}-${idx}`,
            kind,
            startTime: Number(startTime.toFixed(2)),
            endTime: Number(endTime.toFixed(2)),
            title: String(ov.title || specs.projectionName),
            body: String(ov.body || ''),
            badgeText: String(
              ov.badgeText ||
                (kind === 'referenceImage'
                  ? 'CR TARGET'
                  : kind === 'techSpec'
                  ? 'FACTORS'
                  : kind === 'caution'
                  ? 'จุดระวัง'
                  : 'POSITION CHECK')
            ),
            assetId: matchedAsset?.id,
            pinX: typeof ov.pinX === 'number' ? Math.max(0, Math.min(1, ov.pinX)) : 0.5,
            pinY: typeof ov.pinY === 'number' ? Math.max(0, Math.min(1, ov.pinY)) : 0.5,
            highlightField: ov.highlightField ?? undefined,
          };
        })
        .sort((a, b) => a.startTime - b.startTime)
    : project.overlays;

  const subtitles: SubtitleCue[] = Array.isArray(parsed.subtitles)
    ? parsed.subtitles
        .filter((s) => typeof s.text === 'string' && s.text.trim().length > 0)
        .map((s, idx) => {
          const startTime = Math.max(0, Math.min(duration - 0.3, Number(s.startTime ?? 0)));
          const endTime = Math.max(startTime + 0.5, Math.min(duration, Number(s.endTime ?? startTime + 3)));
          return {
            id: `sub-ai-${Date.now()}-${idx}`,
            startTime: Number(startTime.toFixed(2)),
            endTime: Number(endTime.toFixed(2)),
            text: String(s.text).trim(),
            keywords: Array.isArray(s.keywords) ? s.keywords.map(String) : undefined,
          };
        })
        .sort((a, b) => a.startTime - b.startTime)
    : project.subtitles;

  return {
    ...project,
    title: `${specs.projectionName} - ${specs.thaiTitle}`,
    specs,
    segments,
    overlays,
    subtitles,
  };
}

export async function analyzeProjectWithGemini(
  project: RadCutProject,
  videoFile: File | null,
  apiKey: string,
  onProgress?: (p: GeminiAnalysisProgress) => void
): Promise<RadCutProject> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('กรุณาใส่ Gemini API Key ในปุ่ม "ตั้งค่า AI" ก่อนสั่งวิเคราะห์');
  }

  if (!videoFile && project.assets.length === 0) {
    throw new Error('กรุณาอัปโหลดคลิปวิดีโอหรือไฟล์ประกอบการเรียนอย่างน้อย 1 ไฟล์ก่อนครับ');
  }

  const parts: Array<Record<string, unknown>> = [{ text: RADTECH_AI_PROMPT }];

  const studyTexts = project.assets
    .map((a, idx) =>
      a.extractedText
        ? `[ไฟล์ประกอบ #${idx}: ${a.name}]\n${a.extractedText}`
        : `[ไฟล์ประกอบ #${idx}: ${a.name}]`
    )
    .join('\n\n');

  parts.push({
    text: `ข้อมูลบริบทโปรเจกต์:\nความยาววิดีโอ: ${project.videoDuration.toFixed(1)} วินาที\nจำนวนไฟล์ภาพ/สไลด์ที่แนบ (assetIndex 0..${Math.max(0, project.assets.length - 1)}): ${project.assets.length}\n\nข้อความจากสไลด์/เอกสารเรียน:\n${studyTexts || 'ไม่มีข้อความจาก PDF (ให้เน้นวิเคราะห์จากเสียงอาจารย์และรูปที่แนบ)'}`,
  });

  // Attach up to 6 study images (JPEG/PNG only; skip SVG data URLs because Gemini expects raster images)
  const rasterAssets = project.assets
    .map((asset, index) => ({ asset, index }))
    .filter(({ asset }) => /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(asset.dataUrl))
    .slice(0, 6);

  for (const { asset, index } of rasterAssets) {
    const inline = dataUrlToInlinePart(asset.dataUrl);
    if (inline) {
      parts.push({ text: `ภาพประกอบ assetIndex=${index} (${asset.name}):` });
      parts.push({ inline_data: { mime_type: inline.mimeType, data: inline.data } });
    }
  }

  if (videoFile) {
    onProgress?.({ stage: 'กำลังบีบอัดเสียงพูดอาจารย์ (16kHz Mono)...', percent: 20 });
    const wavBlob = await extractCompactWavForGemini(videoFile);

    if (wavBlob.size <= 6 * 1024 * 1024) {
      onProgress?.({ stage: 'กำลังส่งเสียงและไฟล์เรียนให้ Gemini AI...', percent: 45 });
      const b64 = await blobToBase64(wavBlob);
      parts.push({ inline_data: { mime_type: 'audio/wav', data: b64 } });
    } else {
      onProgress?.({ stage: 'กำลังอัปโหลดเสียงคลิปยาวผ่าน Gemini Files API...', percent: 40 });
      const fileUri = await uploadAudioToGeminiFilesApi(wavBlob, cleanKey, videoFile.name);
      parts.push({ file_data: { mime_type: 'audio/wav', file_uri: fileUri } });
    }
  }

  onProgress?.({ stage: 'Gemini กำลังวิเคราะห์ช่วงตัด ซับไตเติล และค่าเทคนิค...', percent: 72 });

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error('Gemini API Key ไม่ถูกต้องหรือไม่มีสิทธิ์ใช้งาน กรุณาตรวจสอบ Key ในหน้าตั้งค่า');
    }
    if (response.status === 429) {
      throw new Error('โควตา Gemini API เต็มชั่วคราว กรุณารอสักครู่แล้วลองใหม่');
    }
    throw new Error(`Gemini ตอบกลับผิดพลาด (${response.status}): ${errText.slice(0, 180)}`);
  }

  onProgress?.({ stage: 'กำลังประกอบ Timeline และการ์ดโมชั่น...', percent: 90 });

  const json = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const outputText = json.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!outputText.trim()) {
    throw new Error('Gemini ไม่ได้ส่งข้อมูล Storyboard กลับมา');
  }

  onProgress?.({ stage: 'วิเคราะห์เสร็จสมบูรณ์', percent: 100 });
  return applyStoryboardJsonToProject(outputText, project);
}

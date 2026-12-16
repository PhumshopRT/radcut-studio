import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AssetSidebar } from './components/AssetSidebar';
import { ExportModal } from './components/ExportModal';
import { InspectorPanel, type InspectorTab } from './components/InspectorPanel';
import { SettingsModal } from './components/SettingsModal';
import { SkillModal } from './components/SkillModal';
import { StagePlayer } from './components/StagePlayer';
import { TimelinePanel } from './components/TimelinePanel';
import { TopBar } from './components/TopBar';
import { createDemoProject } from './data/demoProject';
import { analyzeProjectWithGemini, applyStoryboardJsonToProject } from './engine/geminiAnalyzer';
import {
  extractAssetsFromPdf,
  loadImageFileAsAsset,
  parseRadTechSpecsFromText,
} from './engine/pdfExtractor';
import { analyzeVideoSilence } from './engine/silenceDetector';
import {
  getTotalOutputDuration,
  outputTimeToPhase,
  sourceTimeToOutputTime,
} from './engine/timelineMath';
import type {
  AspectRatio,
  OverlayItem,
  OverlayKind,
  RadCutProject,
  StudyAsset,
  SubtitleCue,
} from './types/project';

const LS_API_KEY = 'radcut_gemini_api_key';
const LS_THRESHOLD_DB = 'radcut_silence_db';
const LS_MIN_SILENCE = 'radcut_silence_sec';

function parseSrtTime(ts: string): number {
  const m = ts.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

function parseSrtText(raw: string): SubtitleCue[] {
  const blocks = raw.replace(/\r\n/g, '\n').trim().split(/\n\s*\n/);
  const cues: SubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx < 0) continue;
    const [sPart, ePart] = lines[timeLineIdx].split('-->');
    const text = lines.slice(timeLineIdx + 1).join(' ').trim();
    if (!text) continue;
    const startTime = parseSrtTime(sPart);
    const endTime = Math.max(startTime + 0.4, parseSrtTime(ePart));
    cues.push({
      id: `sub-srt-${Date.now()}-${cues.length}`,
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(endTime.toFixed(2)),
      text,
    });
  }
  return cues;
}

export function App() {
  const [project, setProject] = useState<RadCutProject>(() => createDemoProject());
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  const [outputTime, setOutputTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [skipCuts, setSkipCuts] = useState(true);

  const [activeTab, setActiveTab] = useState<InspectorTab>('specs');
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>('seg-2');
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>('ov-1');
  const [selectedSubtitleId, setSelectedSubtitleId] = useState<string | null>('sub-1');

  const [isBusy, setIsBusy] = useState(false);
  const [busyMessage, setBusyMessage] = useState('');
  const [pdfProgress, setPdfProgress] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSkillOpen, setIsSkillOpen] = useState(false);

  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem(LS_API_KEY) || '');
  const [thresholdDb, setThresholdDb] = useState<number>(() => {
    const val = Number(localStorage.getItem(LS_THRESHOLD_DB));
    return Number.isFinite(val) && val !== 0 ? val : -34;
  });
  const [minSilenceSec, setMinSilenceSec] = useState<number>(() => {
    const val = Number(localStorage.getItem(LS_MIN_SILENCE));
    return Number.isFinite(val) && val > 0 ? val : 1.2;
  });

  // Preload all StudyAsset images into an HTMLImageElement map for synchronous Canvas rendering
  const [assetImageMap, setAssetImageMap] = useState<Map<string, HTMLImageElement>>(() => new Map());

  useEffect(() => {
    let cancelled = false;
    const nextMap = new Map<string, HTMLImageElement>();
    const promises = project.assets.map(
      (asset) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            nextMap.set(asset.id, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = asset.dataUrl;
        })
    );

    Promise.all(promises).then(() => {
      if (!cancelled) {
        setAssetImageMap(nextMap);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [project.assets]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  // Compute current sourceTime corresponding to outputTime
  const currentSourceTime = useMemo(() => {
    const phase = outputTimeToPhase(project, outputTime, skipCuts);
    if (phase.phase === 'video') return phase.sourceTime;
    if (phase.phase === 'intro') return project.segments[0]?.start ?? 0;
    return project.videoDuration;
  }, [project, outputTime, skipCuts]);

  // Playback loop (RAF) + audio sync with real <video>
  useEffect(() => {
    if (!isPlaying) {
      if (videoElRef.current && !videoElRef.current.paused) {
        videoElRef.current.pause();
      }
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    const totalDur = getTotalOutputDuration(project, skipCuts);

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      setOutputTime((prev) => {
        const next = prev + dt;
        if (next >= totalDur) {
          setIsPlaying(false);
          if (videoElRef.current && !videoElRef.current.paused) {
            videoElRef.current.pause();
          }
          return 0;
        }

        const phase = outputTimeToPhase(project, next, skipCuts);
        const vid = videoElRef.current;
        if (vid && !project.isDemo) {
          if (phase.phase === 'video') {
            if (Math.abs(vid.currentTime - phase.sourceTime) > 0.22) {
              vid.currentTime = phase.sourceTime;
            }
            if (vid.paused) {
              vid.muted = false;
              void vid.play().catch(() => undefined);
            }
          } else if (!vid.paused) {
            vid.pause();
          }
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [isPlaying, project, skipCuts]);

  // Sync <video> frame when paused & scrubbing
  useEffect(() => {
    if (isPlaying || project.isDemo) return;
    const vid = videoElRef.current;
    if (!vid) return;
    const phase = outputTimeToPhase(project, outputTime, skipCuts);
    if (phase.phase === 'video' && Math.abs(vid.currentTime - phase.sourceTime) > 0.04) {
      vid.currentTime = phase.sourceTime;
    }
  }, [isPlaying, outputTime, project, skipCuts]);

  // Spacebar play/pause shortcut outside form fields
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isExportOpen || isSettingsOpen || isSkillOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExportOpen, isSettingsOpen, isSkillOpen]);

  const handleSeekOutputTime = useCallback(
    (nextTime: number) => {
      const total = getTotalOutputDuration(project, skipCuts);
      const clamped = Math.max(0, Math.min(total, nextTime));
      setOutputTime(clamped);
    },
    [project, skipCuts]
  );

  const handleSeekSourceTime = useCallback(
    (sourceSec: number) => {
      const out = sourceTimeToOutputTime(project, sourceSec, skipCuts);
      setOutputTime(out);
    },
    [project, skipCuts]
  );

  const handleLoadDemo = () => {
    setIsPlaying(false);
    setErrorMessage(null);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }
    setVideoFile(null);
    const demo = createDemoProject();
    setProject(demo);
    setOutputTime(0);
    setSelectedSegmentId(demo.segments[1]?.id || null);
    setSelectedOverlayId(demo.overlays[0]?.id || null);
    setSelectedSubtitleId(demo.subtitles[0]?.id || null);
  };

  const handleUploadVideo = async (file: File) => {
    setIsPlaying(false);
    setErrorMessage(null);
    setIsBusy(true);
    setBusyMessage('กำลังโหลดข้อมูลวิดีโอและตรวจจับช่วงเงียบอัตโนมัติ...');

    try {
      const nextUrl = URL.createObjectURL(file);
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoUrl(nextUrl);
      setVideoFile(file);

      const meta = await new Promise<{ duration: number; width: number; height: number }>((resolve, reject) => {
        const probe = document.createElement('video');
        probe.preload = 'metadata';
        probe.onloadedmetadata = () => {
          resolve({
            duration: Number.isFinite(probe.duration) ? probe.duration : 10,
            width: probe.videoWidth || 1080,
            height: probe.videoHeight || 1920,
          });
        };
        probe.onerror = () => reject(new Error('ไม่สามารถเปิดไฟล์วิดีโอนี้ได้ กรุณาใช้ .MP4 หรือ .MOV'));
        probe.src = nextUrl;
      });

      const silenceResult = await analyzeVideoSilence(file, meta.duration, {
        thresholdDb,
        minSilenceSec,
      });

      const autoAspect: AspectRatio = meta.height >= meta.width ? '9:16' : '16:9';

      setProject((prev) => ({
        ...prev,
        id: `proj-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ''),
        isDemo: false,
        aspectRatio: autoAspect,
        videoName: file.name,
        videoDuration: meta.duration,
        videoWidth: meta.width,
        videoHeight: meta.height,
        waveformPeaks: silenceResult.waveformPeaks,
        segments: silenceResult.segments,
        overlays: [],
        subtitles: [],
      }));
      setOutputTime(0);
      setSelectedSegmentId(silenceResult.segments[0]?.id || null);
      setSelectedOverlayId(null);
      setSelectedSubtitleId(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'เปิดไฟล์วิดีโอไม่สำเร็จ');
    } finally {
      setIsBusy(false);
      setBusyMessage('');
    }
  };

  const handleUploadStudyFiles = async (fileList: FileList) => {
    setErrorMessage(null);
    const files = Array.from(fileList);
    const newAssets: StudyAsset[] = [];

    try {
      for (const file of files) {
        if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
          const pdfAssets = await extractAssetsFromPdf(file, (cur, total) => {
            setPdfProgress(`กำลังแยกหน้าไฟล์ PDF: หน้า ${cur}/${total}...`);
          });
          newAssets.push(...pdfAssets);
        } else if (file.type.startsWith('image/')) {
          setPdfProgress(`กำลังเตรียมรูปภาพ ${file.name}...`);
          const imgAsset = await loadImageFileAsAsset(file);
          newAssets.push(imgAsset);
        }
      }

      if (newAssets.length > 0) {
        const combinedText = newAssets.map((a) => a.extractedText || '').join('\n');
        setProject((prev) => {
          const detectedSpecs = parseRadTechSpecsFromText(combinedText, prev.specs);
          return {
            ...prev,
            assets: [...prev.assets, ...newAssets],
            specs: {
              ...prev.specs,
              ...detectedSpecs,
            },
          };
        });
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'อ่านไฟล์ประกอบการเรียนไม่สำเร็จ');
    } finally {
      setPdfProgress(null);
    }
  };

  const handleAutoCutSilence = async () => {
    setErrorMessage(null);
    if (project.isDemo) {
      // Re-run demo segment preset cleanly
      const demo = createDemoProject();
      setProject((prev) => ({
        ...prev,
        segments: demo.segments,
        waveformPeaks: demo.waveformPeaks,
      }));
      return;
    }
    if (!videoFile) {
      setErrorMessage('กรุณาอัปโหลดไฟล์วิดีโอก่อนตัดช่วงเงียบ');
      return;
    }

    setIsBusy(true);
    setBusyMessage('กำลังวิเคราะห์กราฟเสียงเพื่อตัดช่วงเงียบ...');
    try {
      const result = await analyzeVideoSilence(videoFile, project.videoDuration, {
        thresholdDb,
        minSilenceSec,
      });
      setProject((prev) => ({
        ...prev,
        segments: result.segments,
        waveformPeaks: result.waveformPeaks,
      }));
      setSelectedSegmentId(result.segments[0]?.id || null);
      setOutputTime(0);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'วิเคราะห์ช่วงเงียบไม่สำเร็จ');
    } finally {
      setIsBusy(false);
      setBusyMessage('');
    }
  };

  const handleRunGeminiAnalysis = async () => {
    setErrorMessage(null);
    if (!apiKey.trim()) {
      setErrorMessage('ยังไม่ได้ใส่ Gemini API Key กรุณากดตั้งค่าเพื่อใส่ Key หรือใช้ปุ่มตัดช่วงเงียบฟรีแทน');
      return;
    }
    setIsBusy(true);
    setBusyMessage('กำลังเตรียมข้อมูลส่ง Gemini...');
    try {
      const updated = await analyzeProjectWithGemini(project, videoFile, apiKey, (p) => {
        setBusyMessage(`${p.stage} (${p.percent}%)`);
      });
      setProject(updated);
      setSelectedSegmentId(updated.segments[0]?.id || null);
      setSelectedOverlayId(updated.overlays[0]?.id || null);
      setSelectedSubtitleId(updated.subtitles[0]?.id || null);
      setOutputTime(0);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'วิเคราะห์ด้วย Gemini AI ไม่สำเร็จ');
    } finally {
      setIsBusy(false);
      setBusyMessage('');
    }
  };

  const handleToggleSegmentKeep = (segId: string) => {
    setProject((prev) => ({
      ...prev,
      segments: prev.segments.map((s) => (s.id === segId ? { ...s, keep: !s.keep } : s)),
    }));
  };

  const handleSplitAtPlayhead = () => {
    const t = Number(currentSourceTime.toFixed(2));
    const idx = project.segments.findIndex((s) => t - s.start > 0.3 && s.end - t > 0.3);
    if (idx < 0) return;

    const target = project.segments[idx];
    const first = {
      ...target,
      end: t,
    };
    const second = {
      ...target,
      id: `seg-split-${Date.now()}`,
      start: t,
      label: `${target.label} (ต่อ)`,
    };

    const nextSegments = [
      ...project.segments.slice(0, idx),
      first,
      second,
      ...project.segments.slice(idx + 1),
    ];
    setProject((prev) => ({ ...prev, segments: nextSegments }));
    setSelectedSegmentId(second.id);
  };

  const handleAddOverlay = (kind: OverlayKind, assetOverride?: StudyAsset) => {
    const start = Number(Math.max(0, Math.min(Math.max(0, project.videoDuration - 1), currentSourceTime)).toFixed(2));
    const end = Number(Math.min(Math.max(4, project.videoDuration), start + 4.0).toFixed(2));
    const chosenAsset = assetOverride || project.assets[0];

    const defaults: Record<OverlayKind, { title: string; body: string; badge: string }> = {
      referenceImage: {
        title: chosenAsset ? chosenAsset.name.replace(/\.[^/.]+$/, '') : project.specs.projectionName,
        body: project.specs.cr || 'ภาพอ้างอิงจากสไลด์เรียน',
        badge: 'CR TARGET',
      },
      techSpec: {
        title: 'ค่าเทคนิคมาตรฐาน',
        body: `${project.specs.kvp} • ${project.specs.mas}`,
        badge: 'FACTORS',
      },
      keyPoint: {
        title: 'จุดสำคัญในการจัดท่า',
        body: project.specs.positioningNotes[0] || 'วางอวัยวะแนบสนิทกับแผ่น IR',
        badge: 'POSITION CHECK',
      },
      caution: {
        title: 'ข้อควรระวังตอนสอบ',
        body: 'เช็ก Marker R/L และขอบเขต Collimation ก่อนฉาย',
        badge: 'จุดพลาดบ่อย',
      },
    };

    const newOv: OverlayItem = {
      id: `ov-${Date.now()}`,
      kind,
      startTime: start,
      endTime: end,
      title: defaults[kind].title,
      body: defaults[kind].body,
      badgeText: defaults[kind].badge,
      assetId: kind === 'referenceImage' ? chosenAsset?.id : undefined,
      pinX: kind === 'referenceImage' ? 0.5 : undefined,
      pinY: kind === 'referenceImage' ? 0.5 : undefined,
      highlightField: kind === 'techSpec' ? 'kvp' : undefined,
    };

    setProject((prev) => ({
      ...prev,
      overlays: [...prev.overlays, newOv].sort((a, b) => a.startTime - b.startTime),
    }));
    setSelectedOverlayId(newOv.id);
    setActiveTab('overlays');
    handleSeekSourceTime(start + 0.35);
  };

  const handleAddSubtitle = () => {
    const start = Number(Math.max(0, Math.min(Math.max(0, project.videoDuration - 1), currentSourceTime)).toFixed(2));
    const end = Number(Math.min(Math.max(3, project.videoDuration), start + 3.0).toFixed(2));
    const cue: SubtitleCue = {
      id: `sub-${Date.now()}`,
      startTime: start,
      endTime: end,
      text: 'จัดวางท่าผู้ป่วยและตรวจสอบ CR ตั้งฉากกับแผ่นรับภาพ',
    };
    setProject((prev) => ({
      ...prev,
      subtitles: [...prev.subtitles, cue].sort((a, b) => a.startTime - b.startTime),
    }));
    setSelectedSubtitleId(cue.id);
    setActiveTab('subtitles');
    handleSeekSourceTime(start + 0.15);
  };

  return (
    <div className="min-h-screen bg-[#121110] text-[#F2EDE4]">
      {/* Hidden <video> element used for decoding real user clips */}
      {videoUrl && (
        <video
          ref={videoElRef}
          src={videoUrl}
          playsInline
          preload="auto"
          className="hidden"
          onSeeked={() => {
            // Trigger tiny state nudge so StagePlayer canvas redraws immediately after seek
            setOutputTime((t) => t);
          }}
        />
      )}

      <TopBar
        title={project.title}
        aspectRatio={project.aspectRatio}
        hasApiKey={Boolean(apiKey.trim())}
        onTitleChange={(title) => setProject((p) => ({ ...p, title }))}
        onAspectChange={(aspectRatio) => setProject((p) => ({ ...p, aspectRatio }))}
        onOpenSkill={() => setIsSkillOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenExport={() => {
          setIsPlaying(false);
          setIsExportOpen(true);
        }}
      />

      <main className="mx-auto max-w-[1640px] p-3 sm:p-4">
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[290px_minmax(0,1fr)_340px]">
          <AssetSidebar
            project={project}
            isBusy={isBusy}
            busyMessage={busyMessage}
            errorMessage={errorMessage}
            pdfProgress={pdfProgress}
            onUploadVideo={handleUploadVideo}
            onUploadStudyFiles={handleUploadStudyFiles}
            onLoadDemo={handleLoadDemo}
            onRemoveAsset={(id) =>
              setProject((p) => ({
                ...p,
                assets: p.assets.filter((a) => a.id !== id),
                overlays: p.overlays.map((o) => (o.assetId === id ? { ...o, assetId: undefined } : o)),
              }))
            }
            onQuickAddAssetOverlay={(asset) => handleAddOverlay('referenceImage', asset)}
            onAutoCutSilence={handleAutoCutSilence}
            onRunGeminiAnalysis={handleRunGeminiAnalysis}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onClearError={() => setErrorMessage(null)}
          />

          <StagePlayer
            project={project}
            videoEl={videoElRef.current}
            assetImageMap={assetImageMap}
            outputTime={outputTime}
            isPlaying={isPlaying}
            skipCuts={skipCuts}
            onSeekOutputTime={handleSeekOutputTime}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onToggleSkipCuts={setSkipCuts}
          />

          <InspectorPanel
            project={project}
            activeTab={activeTab}
            selectedOverlayId={selectedOverlayId}
            selectedSubtitleId={selectedSubtitleId}
            currentSourceTime={currentSourceTime}
            onTabChange={setActiveTab}
            onUpdateSpecs={(patch) =>
              setProject((p) => ({ ...p, specs: { ...p.specs, ...patch } }))
            }
            onUpdateMotionStyle={(patch) =>
              setProject((p) => ({ ...p, motionStyle: { ...p.motionStyle, ...patch } }))
            }
            onUpdateFontConfig={(patch) =>
              setProject((p) => ({ ...p, fontConfig: { ...p.fontConfig, ...patch } }))
            }
            onSelectOverlay={setSelectedOverlayId}
            onAddOverlay={(kind) => handleAddOverlay(kind)}
            onUpdateOverlay={(id, patch) =>
              setProject((p) => ({
                ...p,
                overlays: p.overlays.map((o) => (o.id === id ? { ...o, ...patch } : o)),
              }))
            }
            onDeleteOverlay={(id) => {
              setProject((p) => ({ ...p, overlays: p.overlays.filter((o) => o.id !== id) }));
              if (selectedOverlayId === id) setSelectedOverlayId(null);
            }}
            onSelectSubtitle={setSelectedSubtitleId}
            onAddSubtitle={handleAddSubtitle}
            onUpdateSubtitle={(id, patch) =>
              setProject((p) => ({
                ...p,
                subtitles: p.subtitles.map((s) => (s.id === id ? { ...s, ...patch } : s)),
              }))
            }
            onDeleteSubtitle={(id) => {
              setProject((p) => ({ ...p, subtitles: p.subtitles.filter((s) => s.id !== id) }));
              if (selectedSubtitleId === id) setSelectedSubtitleId(null);
            }}
            onImportSrt={(rawSrt) => {
              const cues = parseSrtText(rawSrt);
              if (cues.length > 0) {
                setProject((p) => ({ ...p, subtitles: cues }));
                setSelectedSubtitleId(cues[0].id);
              }
            }}
          />
        </div>

        <div className="mt-3.5">
          <TimelinePanel
            project={project}
            currentSourceTime={currentSourceTime}
            selectedSegmentId={selectedSegmentId}
            selectedOverlayId={selectedOverlayId}
            selectedSubtitleId={selectedSubtitleId}
            onSeekSourceTime={handleSeekSourceTime}
            onSelectSegment={setSelectedSegmentId}
            onToggleSegmentKeep={handleToggleSegmentKeep}
            onSplitAtPlayhead={handleSplitAtPlayhead}
            onSelectOverlay={(id) => {
              setSelectedOverlayId(id);
              setActiveTab('overlays');
            }}
            onAddOverlayAtPlayhead={() => handleAddOverlay('keyPoint')}
            onSelectSubtitle={(id) => {
              setSelectedSubtitleId(id);
              setActiveTab('subtitles');
            }}
            onAddSubtitleAtPlayhead={handleAddSubtitle}
          />
        </div>
      </main>

      <ExportModal
        isOpen={isExportOpen}
        project={project}
        videoFile={videoFile}
        videoEl={videoElRef.current}
        assetImageMap={assetImageMap}
        onClose={() => setIsExportOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        apiKey={apiKey}
        thresholdDb={thresholdDb}
        minSilenceSec={minSilenceSec}
        project={project}
        onSaveSettings={(nextKey, nextDb, nextMin) => {
          setApiKey(nextKey);
          setThresholdDb(nextDb);
          setMinSilenceSec(nextMin);
          localStorage.setItem(LS_API_KEY, nextKey);
          localStorage.setItem(LS_THRESHOLD_DB, String(nextDb));
          localStorage.setItem(LS_MIN_SILENCE, String(nextMin));
        }}
        onImportStoryboardJson={(rawJson) => {
          const nextProject = applyStoryboardJsonToProject(rawJson, project);
          setProject(nextProject);
        }}
        onClose={() => setIsSettingsOpen(false)}
      />

      <SkillModal isOpen={isSkillOpen} onClose={() => setIsSkillOpen(false)} />
    </div>
  );
}

export default App;

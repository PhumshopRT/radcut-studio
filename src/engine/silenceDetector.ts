import type { CutSegment } from '../types/project';

export interface SilenceAnalysisOptions {
  thresholdDb?: number;     // default -34 dB
  minSilenceSec?: number;   // default 1.2 s
  paddingSec?: number;      // default 0.25 s
  waveformBins?: number;    // default 120
}

export interface SilenceAnalysisResult {
  segments: CutSegment[];
  waveformPeaks: number[];
  hasAudio: boolean;
}

function getAudioContextClass(): typeof AudioContext {
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = win.AudioContext || win.webkitAudioContext;
  if (!Ctor) {
    throw new Error('เบราว์เซอร์นี้ไม่รองรับ Web Audio API');
  }
  return Ctor;
}

export async function analyzeVideoSilence(
  file: File,
  videoDuration: number,
  options: SilenceAnalysisOptions = {}
): Promise<SilenceAnalysisResult> {
  const thresholdDb = options.thresholdDb ?? -34;
  const minSilenceSec = options.minSilenceSec ?? 1.2;
  const paddingSec = options.paddingSec ?? 0.25;
  const waveformBins = options.waveformBins ?? 120;

  const safeDuration = Math.max(0.5, videoDuration);
  if (file.size > 300 * 1024 * 1024) {
    return {
      segments: [
        {
          id: 'seg-full-1',
          start: 0,
          end: Number(safeDuration.toFixed(2)),
          keep: true,
          label: 'คลิปขนาดใหญ่ (>300MB) - กดแบ่งช่วงเองหรือใช้ Gemini',
          kind: 'speech',
        },
      ],
      waveformPeaks: Array.from({ length: waveformBins }, () => 0.25),
      hasAudio: false,
    };
  }

  const AudioCtx = getAudioContextClass();
  const ctx = new AudioCtx();

  try {
    const buffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(buffer.slice(0));
    const channelData = decoded.getChannelData(0);
    const sampleRate = decoded.sampleRate;
    const duration = Math.max(safeDuration, decoded.duration);

    // 1. Waveform peaks for UI visualization
    const samplesPerBin = Math.max(1, Math.floor(channelData.length / waveformBins));
    const peaks: number[] = [];
    for (let i = 0; i < waveformBins; i++) {
      const startIdx = i * samplesPerBin;
      const endIdx = Math.min(channelData.length, startIdx + samplesPerBin);
      let maxAmp = 0;
      for (let j = startIdx; j < endIdx; j += 4) {
        const abs = Math.abs(channelData[j]);
        if (abs > maxAmp) maxAmp = abs;
      }
      peaks.push(Number(Math.min(1, maxAmp).toFixed(3)));
    }

    // 2. Compute 100ms RMS windows to detect silence
    const windowSec = 0.1;
    const windowSamples = Math.max(1, Math.floor(sampleRate * windowSec));
    const totalWindows = Math.ceil(channelData.length / windowSamples);
    const thresholdAmp = Math.pow(10, thresholdDb / 20);

    const isSilentWindow: boolean[] = [];
    for (let w = 0; w < totalWindows; w++) {
      const start = w * windowSamples;
      const end = Math.min(channelData.length, start + windowSamples);
      let sumSq = 0;
      const count = Math.max(1, end - start);
      for (let j = start; j < end; j++) {
        const v = channelData[j];
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / count);
      isSilentWindow.push(rms < thresholdAmp);
    }

    // Group contiguous silent windows >= minSilenceSec
    const minSilentWindows = Math.max(3, Math.round(minSilenceSec / windowSec));
    const rawSilences: Array<{ start: number; end: number }> = [];
    let runStart = -1;

    for (let w = 0; w <= totalWindows; w++) {
      const silent = w < totalWindows ? isSilentWindow[w] : false;
      if (silent && runStart === -1) {
        runStart = w;
      } else if (!silent && runStart !== -1) {
        const runLen = w - runStart;
        if (runLen >= minSilentWindows) {
          const s = Math.max(0, runStart * windowSec + paddingSec);
          const e = Math.min(duration, w * windowSec - paddingSec);
          if (e - s >= 0.45) {
            rawSilences.push({ start: s, end: e });
          }
        }
        runStart = -1;
      }
    }

    // Convert silence intervals into continuous alternating speech/silence segments
    const segments: CutSegment[] = [];
    let cursor = 0;
    let speechIdx = 1;
    let silenceIdx = 1;

    for (const sil of rawSilences) {
      if (sil.start - cursor > 0.25) {
        segments.push({
          id: `seg-sp-${speechIdx}`,
          start: Number(cursor.toFixed(2)),
          end: Number(sil.start.toFixed(2)),
          keep: true,
          label: `ช่วงสอนที่ ${speechIdx}`,
          kind: 'speech',
        });
        speechIdx++;
      }
      segments.push({
        id: `seg-sil-${silenceIdx}`,
        start: Number(sil.start.toFixed(2)),
        end: Number(sil.end.toFixed(2)),
        keep: false,
        label: `ช่วงเงียบ (${(sil.end - sil.start).toFixed(1)}s)`,
        kind: 'silence',
      });
      silenceIdx++;
      cursor = sil.end;
    }

    if (duration - cursor > 0.25 || segments.length === 0) {
      segments.push({
        id: `seg-sp-${speechIdx}`,
        start: Number(cursor.toFixed(2)),
        end: Number(duration.toFixed(2)),
        keep: true,
        label: segments.length === 0 ? 'คลิปเต็ม (ไม่พบช่วงเงียบยาว)' : `ช่วงสอนที่ ${speechIdx}`,
        kind: 'speech',
      });
    }

    return { segments, waveformPeaks: peaks, hasAudio: true };
  } catch {
    return {
      segments: [
        {
          id: 'seg-full-1',
          start: 0,
          end: Number(safeDuration.toFixed(2)),
          keep: true,
          label: 'คลิปเต็ม (กดแบ่งช่วงเองบน Timeline ได้)',
          kind: 'speech',
        },
      ],
      waveformPeaks: Array.from({ length: waveformBins }, () => 0.25),
      hasAudio: false,
    };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

function encodeWavFromFloat32(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Downsamples the uploaded video's audio track to compact 16kHz mono WAV so
 * even a 15-minute 2GB iPad MOV compresses to ~28MB for fast Gemini analysis.
 */
export async function extractCompactWavForGemini(file: File): Promise<Blob> {
  const AudioCtx = getAudioContextClass();
  const ctx = new AudioCtx();
  try {
    const arr = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    const targetRate = 16000;
    const targetLength = Math.max(1, Math.ceil(decoded.duration * targetRate));
    const offline = new OfflineAudioContext(1, targetLength, targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return encodeWavFromFloat32(rendered.getChannelData(0), targetRate);
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

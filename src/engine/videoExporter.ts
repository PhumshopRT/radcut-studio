import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { RadCutProject } from '../types/project';
import { ensureProjectFontsLoaded } from './fontManager';
import { renderFrameAtTime } from './motionRenderer';
import {
  getKeptSegmentSlices,
  getTotalOutputDuration,
  outputTimeToPhase,
} from './timelineMath';

export type ExportResolution = '720p' | '1080p';

export interface ExportProgress {
  percent: number;
  stage: string;
  frame: number;
  totalFrames: number;
}

export interface ExportResult {
  blob: Blob;
  mimeType: string;
  extension: 'mp4' | 'webm';
  durationSec: number;
  encoderLabel: string;
}

export function getExportDimensions(
  aspectRatio: RadCutProject['aspectRatio'],
  resolution: ExportResolution
): { width: number; height: number } {
  if (aspectRatio === '9:16') {
    return resolution === '1080p'
      ? { width: 1080, height: 1920 }
      : { width: 720, height: 1280 };
  }
  return resolution === '1080p'
    ? { width: 1920, height: 1080 }
    : { width: 1280, height: 720 };
}

async function pickSupportedVideoConfig(
  width: number,
  height: number,
  fps: number,
  bitrate: number
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  const codecs = [
    'avc1.4d002a',
    'avc1.42002a',
    'avc1.4d0028',
    'avc1.42001f',
    'avc1.640028',
  ];
  for (const codec of codecs) {
    const cfg: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate,
      framerate: fps,
    };
    try {
      const support = await VideoEncoder.isConfigSupported(cfg);
      if (support.supported) {
        return cfg;
      }
    } catch {
      // try next profile
    }
  }
  return null;
}

async function pickSupportedAudioConfig(
  sampleRate = 48000,
  numberOfChannels = 2
): Promise<{ config: AudioEncoderConfig; muxerCodec: 'aac' | 'opus' } | null> {
  if (typeof AudioEncoder === 'undefined') return null;

  const candidates: Array<{ config: AudioEncoderConfig; muxerCodec: 'aac' | 'opus' }> = [
    {
      muxerCodec: 'aac',
      config: {
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels,
        bitrate: 128_000,
      },
    },
    {
      muxerCodec: 'opus',
      config: {
        codec: 'opus',
        sampleRate,
        numberOfChannels,
        bitrate: 128_000,
      },
    },
  ];

  for (const cand of candidates) {
    try {
      const support = await AudioEncoder.isConfigSupported(cand.config);
      if (support.supported) return cand;
    } catch {
      // try next
    }
  }
  return null;
}

function seekVideoElement(video: HTMLVideoElement, targetSec: number): Promise<void> {
  if (Math.abs(video.currentTime - targetSec) < 0.008) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', finish);
      resolve();
    };
    video.addEventListener('seeked', finish, { once: true });
    video.currentTime = Math.max(0, Math.min(video.duration || targetSec, targetSec));
    setTimeout(finish, 450);
  });
}

async function buildEditedAudioBuffer(
  project: RadCutProject,
  videoFile: File | null,
  sampleRate = 48000
): Promise<AudioBuffer | null> {
  const totalSec = getTotalOutputDuration(project, true);
  const totalSamples = Math.max(1, Math.ceil(totalSec * sampleRate));

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx({ sampleRate });
  try {
    const outBuffer = ctx.createBuffer(2, totalSamples, sampleRate);
    if (!videoFile || project.isDemo || videoFile.size > 1200 * 1024 * 1024) {
      return outBuffer;
    }

    const rawBytes = await videoFile.arrayBuffer();
    const decoded = await ctx.decodeAudioData(rawBytes.slice(0));
    const slices = getKeptSegmentSlices(project, true);

    for (let ch = 0; ch < 2; ch++) {
      const srcChan = decoded.getChannelData(Math.min(ch, decoded.numberOfChannels - 1));
      const dstChan = outBuffer.getChannelData(ch);

      for (const slice of slices) {
        const srcStart = Math.floor(slice.segment.start * decoded.sampleRate);
        const dstStart = Math.floor(slice.outputStart * sampleRate);
        const sliceOutSamples = Math.floor(slice.duration * sampleRate);
        const fadeSamples = Math.min(Math.floor(0.015 * sampleRate), Math.floor(sliceOutSamples / 4));

        for (let i = 0; i < sliceOutSamples; i++) {
          const dstIdx = dstStart + i;
          if (dstIdx >= dstChan.length) break;
          const ratio = decoded.sampleRate / sampleRate;
          const srcIdx = Math.min(srcChan.length - 1, srcStart + Math.floor(i * ratio));
          let gain = 1;
          if (i < fadeSamples) gain = i / Math.max(1, fadeSamples);
          else if (i > sliceOutSamples - fadeSamples) {
            gain = (sliceOutSamples - i) / Math.max(1, fadeSamples);
          }
          dstChan[dstIdx] = srcChan[srcIdx] * gain;
        }
      }
    }

    // Automatic speech loudness normalization + gentle limiter so classroom recordings stay clear
    const ch0 = outBuffer.getChannelData(0);
    const ch1 = outBuffer.getChannelData(1);
    let peak = 0;
    let sumSq = 0;
    let count = 0;
    for (const slice of slices) {
      const s0 = Math.floor(slice.outputStart * sampleRate);
      const s1 = Math.min(totalSamples, Math.floor(slice.outputEnd * sampleRate));
      for (let i = s0; i < s1; i++) {
        const a0 = Math.abs(ch0[i]);
        const a1 = Math.abs(ch1[i]);
        const m = a0 > a1 ? a0 : a1;
        if (m > peak) peak = m;
        sumSq += a0 * a0;
        count++;
      }
    }

    if (peak > 0.002 && count > 0) {
      const rms = Math.sqrt(sumSq / count);
      const targetRmsGain = 0.14 / Math.max(0.005, rms);
      const maxSafeGain = 0.9 / peak;
      const boostGain = Math.max(1.0, Math.min(4.5, targetRmsGain, maxSafeGain * 1.4));
      if (boostGain > 1.05) {
        const normDiv = Math.tanh(1.15);
        for (let i = 0; i < totalSamples; i++) {
          ch0[i] = Math.tanh(ch0[i] * boostGain * 1.15) / normDiv;
          ch1[i] = Math.tanh(ch1[i] * boostGain * 1.15) / normDiv;
        }
      }
    }

    return outBuffer;
  } catch {
    return null;
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

async function exportWithWebCodecs(
  project: RadCutProject,
  videoFile: File | null,
  videoEl: HTMLVideoElement | null,
  assetImageMap: Map<string, HTMLImageElement>,
  resolution: ExportResolution,
  signal: AbortSignal,
  onProgress: (p: ExportProgress) => void
): Promise<ExportResult> {
  const fps = 30;
  const { width, height } = getExportDimensions(project.aspectRatio, resolution);
  const bitrate = resolution === '1080p' ? 5_500_000 : 2_800_000;

  const videoCfg = await pickSupportedVideoConfig(width, height, fps, bitrate);
  if (!videoCfg) {
    throw new Error('WEBCODECS_UNSUPPORTED');
  }

  const totalSec = getTotalOutputDuration(project, true);
  const totalFrames = Math.max(1, Math.ceil(totalSec * fps));

  onProgress({
    percent: 4,
    stage: 'กำลังเตรียมเสียงและฟอนต์สำหรับ MP4...',
    frame: 0,
    totalFrames,
  });

  const audioBuffer = await buildEditedAudioBuffer(project, videoFile, 48000);
  const audioChoice = audioBuffer ? await pickSupportedAudioConfig(48000, 2) : null;

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: fps,
    },
    audio: audioChoice
      ? {
          codec: audioChoice.muxerCodec,
          numberOfChannels: 2,
          sampleRate: 48000,
        }
      : undefined,
    fastStart: 'in-memory',
  });

  let encoderFailure: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderFailure = err instanceof Error ? err : new Error(String(err));
    },
  });
  videoEncoder.configure(videoCfg);

  let audioEncoder: AudioEncoder | null = null;
  if (audioChoice && audioBuffer) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => {
        encoderFailure = err instanceof Error ? err : new Error(String(err));
      },
    });
    audioEncoder.configure(audioChoice.config);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ไม่สามารถสร้าง Canvas 2D สำหรับ Export ได้');
  }

  if (videoEl && !project.isDemo) {
    videoEl.pause();
    videoEl.muted = true;
  }

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (signal.aborted) {
      videoEncoder.close();
      audioEncoder?.close();
      throw new Error('EXPORT_ABORTED');
    }
    if (encoderFailure) {
      throw encoderFailure;
    }

    const outTime = frameIdx / fps;
    const phase = outputTimeToPhase(project, outTime, true);
    if (phase.phase === 'video' && videoEl && !project.isDemo) {
      await seekVideoElement(videoEl, phase.sourceTime);
    }

    renderFrameAtTime(ctx, width, height, outTime, project, videoEl, assetImageMap, true);

    const timestampUs = Math.round((frameIdx * 1_000_000) / fps);
    const frame = new VideoFrame(canvas, {
      timestamp: timestampUs,
      duration: Math.round(1_000_000 / fps),
    });

    while (videoEncoder.encodeQueueSize > 8) {
      await new Promise((r) => setTimeout(r, 12));
    }
    videoEncoder.encode(frame, { keyFrame: frameIdx % (fps * 2) === 0 });
    frame.close();

    if (frameIdx % 3 === 0 || frameIdx === totalFrames - 1) {
      const pct = Math.min(88, Math.round(6 + ((frameIdx + 1) / totalFrames) * 82));
      onProgress({
        percent: pct,
        stage: `กำลังเรนเดอร์เฟรม ${frameIdx + 1}/${totalFrames}...`,
        frame: frameIdx + 1,
        totalFrames,
      });
    }
  }

  if (audioEncoder && audioBuffer) {
    onProgress({
      percent: 91,
      stage: 'กำลังเข้ารหัสเสียง AAC...',
      frame: totalFrames,
      totalFrames,
    });
    const chunkFrames = 1024;
    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.getChannelData(1);

    for (let offset = 0; offset < audioBuffer.length; offset += chunkFrames) {
      if (signal.aborted) throw new Error('EXPORT_ABORTED');
      const count = Math.min(chunkFrames, audioBuffer.length - offset);
      const planar = new Float32Array(count * 2);
      planar.set(ch0.subarray(offset, offset + count), 0);
      planar.set(ch1.subarray(offset, offset + count), count);

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate: audioBuffer.sampleRate,
        numberOfFrames: count,
        numberOfChannels: 2,
        timestamp: Math.round((offset * 1_000_000) / audioBuffer.sampleRate),
        data: planar,
      });
      audioEncoder.encode(audioData);
      audioData.close();
    }
    await audioEncoder.flush();
    audioEncoder.close();
  }

  onProgress({
    percent: 96,
    stage: 'กำลังรวมไฟล์ .mp4...',
    frame: totalFrames,
    totalFrames,
  });

  await videoEncoder.flush();
  videoEncoder.close();

  if (encoderFailure) throw encoderFailure;

  muxer.finalize();
  const target = muxer.target as ArrayBufferTarget;
  const blob = new Blob([target.buffer], { type: 'video/mp4' });

  onProgress({
    percent: 100,
    stage: 'Export เสร็จสมบูรณ์',
    frame: totalFrames,
    totalFrames,
  });

  return {
    blob,
    mimeType: 'video/mp4',
    extension: 'mp4',
    durationSec: totalSec,
    encoderLabel: `WebCodecs H.264${audioChoice ? ` + ${audioChoice.muxerCodec.toUpperCase()}` : ''}`,
  };
}

async function exportWithMediaRecorderFallback(
  project: RadCutProject,
  videoFile: File | null,
  videoEl: HTMLVideoElement | null,
  assetImageMap: Map<string, HTMLImageElement>,
  resolution: ExportResolution,
  signal: AbortSignal,
  onProgress: (p: ExportProgress) => void
): Promise<ExportResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('เบราว์เซอร์นี้ไม่รองรับทั้ง WebCodecs และ MediaRecorder');
  }

  const fps = 30;
  const { width, height } = getExportDimensions(project.aspectRatio, resolution);
  const totalSec = getTotalOutputDuration(project, true);
  const totalFrames = Math.max(1, Math.ceil(totalSec * fps));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('สร้าง Canvas ไม่สำเร็จ');

  const mimeCandidates = [
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const stream = canvas.captureStream(fps);

  // Attach edited professor audio track to MediaRecorder fallback stream when available
  let fallbackAudioCtx: AudioContext | null = null;
  let fallbackAudioSrc: AudioBufferSourceNode | null = null;
  const audioBuffer = await buildEditedAudioBuffer(project, videoFile, 48000);
  if (audioBuffer) {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      fallbackAudioCtx = new AudioCtx({ sampleRate: 48000 });
      const dest = fallbackAudioCtx.createMediaStreamDestination();
      const src = fallbackAudioCtx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(dest);
      for (const track of dest.stream.getAudioTracks()) {
        stream.addTrack(track);
      }
      fallbackAudioSrc = src;
    } catch {
      fallbackAudioCtx?.close().catch(() => undefined);
      fallbackAudioCtx = null;
    }
  }

  const chunks: BlobPart[] = [];

  const recorder = new MediaRecorder(
    stream,
    chosenMime ? { mimeType: chosenMime, videoBitsPerSecond: 3_500_000 } : undefined
  );
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const donePromise = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('MediaRecorder เกิดข้อผิดพลาด'));
    recorder.onstop = () => resolve(new Blob(chunks, { type: chosenMime || 'video/webm' }));
  });

  recorder.start(250);
  fallbackAudioSrc?.start();

  try {
    for (let i = 0; i < totalFrames; i++) {
      if (signal.aborted) {
        recorder.stop();
        throw new Error('EXPORT_ABORTED');
      }
      const outTime = i / fps;
      const phase = outputTimeToPhase(project, outTime, true);
      if (phase.phase === 'video' && videoEl && !project.isDemo) {
        await seekVideoElement(videoEl, phase.sourceTime);
      }
      renderFrameAtTime(ctx, width, height, outTime, project, videoEl, assetImageMap, true);
      onProgress({
        percent: Math.min(97, Math.round(((i + 1) / totalFrames) * 96)),
        stage: `กำลังบันทึก Fallback (${i + 1}/${totalFrames})...`,
        frame: i + 1,
        totalFrames,
      });
      await new Promise((r) => setTimeout(r, 1000 / fps));
    }

    recorder.stop();
  } finally {
    try {
      fallbackAudioSrc?.stop();
    } catch {
      // ignore if already stopped
    }
    await fallbackAudioCtx?.close().catch(() => undefined);
  }

  const blob = await donePromise;
  const isMp4 = /mp4/i.test(blob.type);

  onProgress({
    percent: 100,
    stage: 'Export เสร็จสมบูรณ์',
    frame: totalFrames,
    totalFrames,
  });

  return {
    blob,
    mimeType: blob.type || (isMp4 ? 'video/mp4' : 'video/webm'),
    extension: isMp4 ? 'mp4' : 'webm',
    durationSec: totalSec,
    encoderLabel: 'MediaRecorder Fallback',
  };
}

export async function exportProjectVideo(
  project: RadCutProject,
  videoFile: File | null,
  videoEl: HTMLVideoElement | null,
  assetImageMap: Map<string, HTMLImageElement>,
  resolution: ExportResolution,
  signal: AbortSignal,
  onProgress: (p: ExportProgress) => void
): Promise<ExportResult> {
  await ensureProjectFontsLoaded(project.fontConfig);

  try {
    return await exportWithWebCodecs(
      project,
      videoFile,
      videoEl,
      assetImageMap,
      resolution,
      signal,
      onProgress
    );
  } catch (err) {
    if (err instanceof Error && err.message === 'EXPORT_ABORTED') {
      throw err;
    }
    onProgress({
      percent: 5,
      stage: 'กำลังสลับไปโหมดบันทึกมาตรฐานของเบราว์เซอร์...',
      frame: 0,
      totalFrames: 1,
    });
    return exportWithMediaRecorderFallback(
      project,
      videoFile,
      videoEl,
      assetImageMap,
      resolution,
      signal,
      onProgress
    );
  }
}

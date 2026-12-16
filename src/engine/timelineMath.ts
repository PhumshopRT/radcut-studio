import type { CutSegment, OverlayItem, RadCutProject, SubtitleCue } from '../types/project';

export interface KeptSegmentSlice {
  segment: CutSegment;
  outputStart: number;
  outputEnd: number;
  duration: number;
}

export type PlaybackPhase =
  | {
      phase: 'intro';
      outputTime: number;
      localTime: number;
      phaseDuration: number;
      progress: number;
      sourceTime: null;
      segment: null;
    }
  | {
      phase: 'video';
      outputTime: number;
      localTime: number;
      phaseDuration: number;
      progress: number;
      sourceTime: number;
      segment: CutSegment;
    }
  | {
      phase: 'outro';
      outputTime: number;
      localTime: number;
      phaseDuration: number;
      progress: number;
      sourceTime: null;
      segment: null;
    };

export function getIntroDuration(project: RadCutProject): number {
  return project.motionStyle.showIntro ? Math.max(0.5, project.motionStyle.introDuration) : 0;
}

export function getOutroDuration(project: RadCutProject): number {
  return project.motionStyle.showOutro ? Math.max(0.5, project.motionStyle.outroDuration) : 0;
}

export function getKeptSegmentSlices(project: RadCutProject, skipCuts = true): KeptSegmentSlice[] {
  const intro = getIntroDuration(project);
  const filtered = project.segments
    .filter((seg) => (skipCuts ? seg.keep : true) && seg.end > seg.start)
    .slice()
    .sort((a, b) => a.start - b.start);

  const slices: KeptSegmentSlice[] = [];
  let cursor = intro;

  for (const seg of filtered) {
    const duration = Math.max(0, seg.end - seg.start);
    if (duration <= 0.01) continue;
    slices.push({
      segment: seg,
      outputStart: cursor,
      outputEnd: cursor + duration,
      duration,
    });
    cursor += duration;
  }

  return slices;
}

export function getKeptVideoDuration(project: RadCutProject, skipCuts = true): number {
  const slices = getKeptSegmentSlices(project, skipCuts);
  return slices.reduce((sum, s) => sum + s.duration, 0);
}

export function getTotalOutputDuration(project: RadCutProject, skipCuts = true): number {
  const intro = getIntroDuration(project);
  const video = getKeptVideoDuration(project, skipCuts);
  const outro = getOutroDuration(project);
  return Math.max(0.1, intro + video + outro);
}

export function outputTimeToPhase(
  project: RadCutProject,
  rawOutputTime: number,
  skipCuts = true
): PlaybackPhase {
  const intro = getIntroDuration(project);
  const outro = getOutroDuration(project);
  const slices = getKeptSegmentSlices(project, skipCuts);
  const videoTotal = slices.reduce((sum, s) => sum + s.duration, 0);
  const total = Math.max(0.1, intro + videoTotal + outro);
  const outputTime = Math.max(0, Math.min(total, rawOutputTime));

  if (intro > 0 && outputTime < intro) {
    return {
      phase: 'intro',
      outputTime,
      localTime: outputTime,
      phaseDuration: intro,
      progress: Math.min(1, outputTime / intro),
      sourceTime: null,
      segment: null,
    };
  }

  const videoEnd = intro + videoTotal;
  if (slices.length > 0 && (outputTime < videoEnd || outro === 0)) {
    const clampedOut = Math.min(outputTime, videoEnd - 0.0001);
    for (const slice of slices) {
      if (clampedOut >= slice.outputStart && clampedOut <= slice.outputEnd + 0.0001) {
        const localInSlice = Math.max(0, Math.min(slice.duration, clampedOut - slice.outputStart));
        return {
          phase: 'video',
          outputTime,
          localTime: outputTime - intro,
          phaseDuration: videoTotal,
          progress: videoTotal > 0 ? (outputTime - intro) / videoTotal : 0,
          sourceTime: Math.min(slice.segment.end, slice.segment.start + localInSlice),
          segment: slice.segment,
        };
      }
    }
    const last = slices[slices.length - 1];
    return {
      phase: 'video',
      outputTime,
      localTime: videoTotal,
      phaseDuration: videoTotal,
      progress: 1,
      sourceTime: last.segment.end,
      segment: last.segment,
    };
  }

  const localOutro = Math.max(0, outputTime - videoEnd);
  return {
    phase: 'outro',
    outputTime,
    localTime: localOutro,
    phaseDuration: outro || 1,
    progress: outro > 0 ? Math.min(1, localOutro / outro) : 1,
    sourceTime: null,
    segment: null,
  };
}

export function sourceTimeToOutputTime(
  project: RadCutProject,
  sourceTime: number,
  skipCuts = true
): number {
  const slices = getKeptSegmentSlices(project, skipCuts);
  const intro = getIntroDuration(project);
  if (slices.length === 0) return intro;

  for (const slice of slices) {
    if (sourceTime >= slice.segment.start && sourceTime <= slice.segment.end) {
      return slice.outputStart + (sourceTime - slice.segment.start);
    }
    if (sourceTime < slice.segment.start) {
      return slice.outputStart;
    }
  }
  return slices[slices.length - 1].outputEnd;
}

export function getActiveOverlaysAtSourceTime(
  overlays: OverlayItem[],
  sourceTime: number
): OverlayItem[] {
  return overlays.filter((ov) => sourceTime >= ov.startTime && sourceTime <= ov.endTime);
}

export function getActiveSubtitleAtSourceTime(
  subtitles: SubtitleCue[],
  sourceTime: number
): SubtitleCue | null {
  for (const cue of subtitles) {
    if (sourceTime >= cue.startTime && sourceTime <= cue.endTime) {
      return cue;
    }
  }
  return null;
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatShortClock(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

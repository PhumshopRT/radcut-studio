import { useEffect, useRef } from 'react';
import type { RadCutProject } from '../types/project';
import { ensureProjectFontsLoaded } from '../engine/fontManager';
import { renderFrameAtTime } from '../engine/motionRenderer';
import {
  formatTimecode,
  getTotalOutputDuration,
  outputTimeToPhase,
} from '../engine/timelineMath';
import { PauseIcon, PlayIcon, StepBackIcon, StepForwardIcon } from './Icons';

interface StagePlayerProps {
  project: RadCutProject;
  videoEl: HTMLVideoElement | null;
  assetImageMap: Map<string, HTMLImageElement>;
  outputTime: number;
  isPlaying: boolean;
  skipCuts: boolean;
  onSeekOutputTime: (nextTime: number) => void;
  onTogglePlay: () => void;
  onToggleSkipCuts: (skip: boolean) => void;
}

export function StagePlayer({
  project,
  videoEl,
  assetImageMap,
  outputTime,
  isPlaying,
  skipCuts,
  onSeekOutputTime,
  onTogglePlay,
  onToggleSkipCuts,
}: StagePlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const totalDuration = getTotalOutputDuration(project, skipCuts);
  const phase = outputTimeToPhase(project, outputTime, skipCuts);

  const canvasW = project.aspectRatio === '9:16' ? 540 : 960;
  const canvasH = project.aspectRatio === '9:16' ? 960 : 540;

  useEffect(() => {
    void ensureProjectFontsLoaded(project.fontConfig);
  }, [project.fontConfig]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderFrameAtTime(ctx, canvasW, canvasH, outputTime, project, videoEl, assetImageMap, skipCuts);
  }, [canvasW, canvasH, outputTime, project, videoEl, assetImageMap, skipCuts]);

  const phaseLabel =
    phase.phase === 'intro'
      ? 'Title Intro'
      : phase.phase === 'outro'
      ? 'End Cheat Sheet'
      : phase.segment.label;

  return (
    <section
      aria-label="จอพรีวิววิดีโอ"
      className="flex flex-col items-center justify-between rounded-xl border border-[#342F2A] bg-[#1A1816] p-3.5"
    >
      {/* Phase & Output Meta Header */}
      <div className="mb-2.5 flex w-full flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              phase.phase === 'video' && !phase.segment.keep
                ? 'bg-[#D95B46]'
                : 'bg-[#7EB878]'
            }`}
          />
          <span className="max-w-[260px] truncate font-medium text-[#F2EDE4]">{phaseLabel}</span>
        </div>

        <label
          htmlFor="skip-cuts-toggle"
          className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[#342F2A] bg-[#24211E] px-2.5 text-xs text-[#F2EDE4]"
        >
          <input
            id="skip-cuts-toggle"
            type="checkbox"
            checked={skipCuts}
            onChange={(e) => onToggleSkipCuts(e.target.checked)}
            className="h-4 w-4 accent-[#E8B949]"
          />
          <span>ข้ามช่วงที่ตัดออก</span>
        </label>
      </div>

      {/* Responsive Stage Canvas */}
      <div className="flex w-full flex-1 items-center justify-center rounded-lg bg-[#0D0C0B] p-2 sm:p-4">
        <div
          className="relative flex items-center justify-center overflow-hidden rounded-lg border border-[#342F2A] bg-black shadow-lg"
          style={{
            aspectRatio: project.aspectRatio === '9:16' ? '9 / 16' : '16 / 9',
            width: project.aspectRatio === '9:16' ? 'min(100%, 310px)' : 'min(100%, 660px)',
          }}
        >
          <canvas
            ref={canvasRef}
            width={canvasW}
            height={canvasH}
            onClick={onTogglePlay}
            className="h-full w-full cursor-pointer object-contain"
          />
        </div>
      </div>

      {/* Scrub Bar & Playback Controls */}
      <div className="mt-3 flex w-full flex-col gap-2">
        <div className="flex items-center gap-3">
          <span className="w-16 text-xs font-semibold tabular-nums text-[#F2EDE4]">
            {formatTimecode(outputTime)}
          </span>
          <label htmlFor="stage-scrub-range" className="sr-only">
            แถบเลื่อนเวลาพรีวิว
          </label>
          <input
            id="stage-scrub-range"
            type="range"
            min={0}
            max={totalDuration}
            step={0.05}
            value={Math.min(outputTime, totalDuration)}
            onChange={(e) => onSeekOutputTime(Number(e.target.value))}
            className="h-2 flex-1 cursor-pointer accent-[#E8B949]"
          />
          <span className="w-16 text-right text-xs tabular-nums text-[#B3AA9E]">
            {formatTimecode(totalDuration)}
          </span>
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onSeekOutputTime(Math.max(0, outputTime - 3))}
            aria-label="ถอยหลัง 3 วินาที"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#342F2A] bg-[#24211E] px-3 text-xs font-semibold text-[#F2EDE4] transition-colors hover:bg-[#2D2925]"
          >
            <StepBackIcon className="h-4 w-4" />
            <span className="ml-1 tabular-nums">-3s</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'หยุดชั่วคราว' : 'เล่นพรีวิว'}
            className="inline-flex min-h-[44px] min-w-[116px] items-center justify-center gap-2 rounded-lg bg-[#E8B949] px-5 text-xs font-bold text-[#19150F] transition-colors hover:bg-[#F0C65E]"
          >
            {isPlaying ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
            <span>{isPlaying ? 'หยุด (Space)' : 'เล่นพรีวิว'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSeekOutputTime(Math.min(totalDuration, outputTime + 3))}
            aria-label="เดินหน้า 3 วินาที"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#342F2A] bg-[#24211E] px-3 text-xs font-semibold text-[#F2EDE4] transition-colors hover:bg-[#2D2925]"
          >
            <span className="mr-1 tabular-nums">+3s</span>
            <StepForwardIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

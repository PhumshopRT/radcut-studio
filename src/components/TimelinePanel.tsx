import { useRef } from 'react';
import type { RadCutProject } from '../types/project';
import { formatTimecode, getKeptVideoDuration, getTotalOutputDuration } from '../engine/timelineMath';
import { PlusIcon, ScissorsIcon } from './Icons';

interface TimelinePanelProps {
  project: RadCutProject;
  currentSourceTime: number;
  selectedSegmentId: string | null;
  selectedOverlayId: string | null;
  selectedSubtitleId: string | null;
  onSeekSourceTime: (sourceSec: number) => void;
  onSelectSegment: (id: string) => void;
  onToggleSegmentKeep: (id: string) => void;
  onSplitAtPlayhead: () => void;
  onSelectOverlay: (id: string) => void;
  onAddOverlayAtPlayhead: () => void;
  onSelectSubtitle: (id: string) => void;
  onAddSubtitleAtPlayhead: () => void;
}

export function TimelinePanel({
  project,
  currentSourceTime,
  selectedSegmentId,
  selectedOverlayId,
  selectedSubtitleId,
  onSeekSourceTime,
  onSelectSegment,
  onToggleSegmentKeep,
  onSplitAtPlayhead,
  onSelectOverlay,
  onAddOverlayAtPlayhead,
  onSelectSubtitle,
  onAddSubtitleAtPlayhead,
}: TimelinePanelProps) {
  const trackAreaRef = useRef<HTMLDivElement>(null);
  const sourceDur = Math.max(1, project.videoDuration);
  const keptDur = getKeptVideoDuration(project, true);
  const finalDur = getTotalOutputDuration(project, true);
  const playheadPct = Math.max(0, Math.min(100, (currentSourceTime / sourceDur) * 100));

  const selectedSeg = project.segments.find((s) => s.id === selectedSegmentId) || null;

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeekSourceTime(ratio * sourceDur);
  };

  return (
    <section
      aria-label="ไทม์ไลน์ตัดต่อคลิป"
      className="rounded-xl border border-[#342F2A] bg-[#1A1816] p-3.5"
    >
      {/* Toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-[#F2EDE4]">Timeline (เวลาคลิปต้นฉบับ)</span>
          <span className="rounded bg-[#24211E] px-2 py-1 tabular-nums text-[#B3AA9E]">
            คลิปเดิม {formatTimecode(sourceDur)} • คงไว้ {formatTimecode(keptDur)} • จบงาน {formatTimecode(finalDur)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedSeg && (
            <button
              type="button"
              onClick={() => onToggleSegmentKeep(selectedSeg.id)}
              className={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
                selectedSeg.keep
                  ? 'border-[#D95B46]/70 bg-[#2A1916] text-[#F7D7D1] hover:bg-[#3A221E]'
                  : 'border-[#7EB878]/70 bg-[#182617] text-[#CBE8C8] hover:bg-[#223520]'
              }`}
            >
              {selectedSeg.keep ? 'ตัดท่อนที่เลือกออก' : 'เก็บท่อนที่เลือกไว้'}
            </button>
          )}

          <button
            type="button"
            onClick={onSplitAtPlayhead}
            disabled={project.segments.length === 0}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#342F2A] bg-[#24211E] px-3 text-xs font-medium text-[#F2EDE4] transition-colors hover:border-[#E8B949] disabled:opacity-50"
          >
            <ScissorsIcon className="h-3.5 w-3.5 text-[#E8B949]" />
            <span>แบ่งตรงหัวอ่าน</span>
          </button>

          <button
            type="button"
            onClick={onAddOverlayAtPlayhead}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#342F2A] bg-[#24211E] px-3 text-xs font-medium text-[#F2EDE4] transition-colors hover:border-[#E8B949]"
          >
            <PlusIcon className="h-3.5 w-3.5 text-[#E8B949]" />
            <span>การ์ดโมชั่น</span>
          </button>

          <button
            type="button"
            onClick={onAddSubtitleAtPlayhead}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#342F2A] bg-[#24211E] px-3 text-xs font-medium text-[#F2EDE4] transition-colors hover:border-[#E8B949]"
          >
            <PlusIcon className="h-3.5 w-3.5 text-[#E8B949]" />
            <span>ซับไตเติล</span>
          </button>
        </div>
      </div>

      {/* Tracks Container */}
      <div className="overflow-x-auto pb-1">
        <div ref={trackAreaRef} className="relative min-w-[640px] select-none rounded-lg border border-[#342F2A] bg-[#121110] p-2.5">
          {/* Interactive Ruler */}
          <div
            role="slider"
            aria-label="ตำแหน่งเวลาบนไทม์ไลน์"
            aria-valuemin={0}
            aria-valuemax={sourceDur}
            aria-valuenow={Number(currentSourceTime.toFixed(1))}
            tabIndex={0}
            onClick={handleRulerClick}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') onSeekSourceTime(Math.max(0, currentSourceTime - 0.5));
              if (e.key === 'ArrowRight') onSeekSourceTime(Math.min(sourceDur, currentSourceTime + 0.5));
            }}
            className="relative mb-2 flex h-6 cursor-pointer items-center justify-between border-b border-[#342F2A] px-1 text-[10px] tabular-nums text-[#887F74]"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => (
              <span key={frac}>{formatTimecode(sourceDur * frac)}</span>
            ))}
          </div>

          {/* Playhead Needle */}
          <div
            className="pointer-events-none absolute top-2 bottom-2 z-20 w-[2px] bg-[#E8B949]"
            style={{ left: `calc(10px + (100% - 20px) * ${playheadPct / 100})` }}
          >
            <div className="-ml-[5px] h-2.5 w-3 rounded-b-sm bg-[#E8B949]" />
          </div>

          {/* Track 1: Video Segments + Waveform */}
          <div className="mb-2">
            <div className="mb-1 flex items-center justify-between text-[11px] text-[#B3AA9E]">
              <span>วิดีโอ &amp; เสียงพูด (คลิกเพื่อเลือกท่อน)</span>
              <span className="tabular-nums text-[10px] text-[#887F74]">
                หัวอ่าน: {formatTimecode(currentSourceTime)}
              </span>
            </div>
            <div className="relative h-14 w-full overflow-hidden rounded-md border border-[#342F2A] bg-[#1A1816]">
              {/* Waveform bars */}
              <div className="pointer-events-none absolute inset-0 flex items-center gap-[2px] px-1 opacity-45">
                {project.waveformPeaks.map((amp, idx) => (
                  <div
                    key={idx}
                    className="flex-1 rounded-full bg-[#887F74]"
                    style={{ height: `${Math.max(10, Math.round(amp * 86))}%` }}
                  />
                ))}
              </div>

              {/* Segment blocks */}
              {project.segments.map((seg) => {
                const leftPct = (seg.start / sourceDur) * 100;
                const widthPct = ((seg.end - seg.start) / sourceDur) * 100;
                const isSelected = seg.id === selectedSegmentId;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => {
                      onSelectSegment(seg.id);
                      onSeekSourceTime(seg.start + 0.05);
                    }}
                    style={{ left: `${leftPct}%`, width: `${Math.max(1.5, widthPct)}%` }}
                    title={`${seg.label} (${formatTimecode(seg.start)} - ${formatTimecode(seg.end)})`}
                    className={`absolute top-1 bottom-1 flex items-center justify-between overflow-hidden rounded px-2 text-left text-[11px] font-medium transition-all ${
                      seg.keep
                        ? 'border border-[#7EB878]/65 bg-[#7EB878]/20 text-[#EBF7E9] hover:bg-[#7EB878]/30'
                        : 'cut-stripe-bg border border-[#D95B46]/65 text-[#F4CFC8] hover:border-[#D95B46]'
                    } ${isSelected ? 'ring-2 ring-[#E8B949]' : ''}`}
                  >
                    <span className="truncate">{seg.label}</span>
                    {widthPct > 12 && (
                      <span
                        className={`ml-1 shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          seg.keep ? 'bg-[#7EB878] text-[#111D10]' : 'bg-[#D95B46] text-[#FFF9F2]'
                        }`}
                      >
                        {seg.keep ? 'KEEP' : 'CUT'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track 2: Motion Overlays */}
          <div className="mb-2">
            <div className="mb-1 text-[11px] text-[#B3AA9E]">การ์ดโมชั่น &amp; รูปประกอบ ({project.overlays.length})</div>
            <div className="relative h-10 w-full overflow-hidden rounded-md border border-[#342F2A] bg-[#1A1816]">
              {project.overlays.map((ov) => {
                const leftPct = (ov.startTime / sourceDur) * 100;
                const widthPct = ((ov.endTime - ov.startTime) / sourceDur) * 100;
                const isSel = ov.id === selectedOverlayId;
                const styleMap: Record<string, string> = {
                  referenceImage: 'border-[#F3D772]/80 bg-[#F3D772]/22 text-[#F9EBB4]',
                  techSpec: 'border-[#D9C7A8]/80 bg-[#D9C7A8]/20 text-[#F5F0E6]',
                  keyPoint: 'border-[#C5DFB4]/80 bg-[#C5DFB4]/20 text-[#DDF0D2]',
                  caution: 'border-[#C94A38]/80 bg-[#C94A38]/25 text-[#FADBD6]',
                };
                return (
                  <button
                    key={ov.id}
                    type="button"
                    onClick={() => {
                      onSelectOverlay(ov.id);
                      onSeekSourceTime(ov.startTime + 0.35);
                    }}
                    style={{ left: `${leftPct}%`, width: `${Math.max(2, widthPct)}%` }}
                    className={`absolute top-1 bottom-1 flex items-center overflow-hidden rounded border px-2 text-left text-[11px] font-medium ${
                      styleMap[ov.kind] || ''
                    } ${isSel ? 'ring-2 ring-[#E8B949]' : ''}`}
                  >
                    <span className="truncate">{ov.title || ov.badgeText}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track 3: Subtitles */}
          <div>
            <div className="mb-1 text-[11px] text-[#B3AA9E]">ซับไตเติล ({project.subtitles.length})</div>
            <div className="relative h-9 w-full overflow-hidden rounded-md border border-[#342F2A] bg-[#1A1816]">
              {project.subtitles.map((cue) => {
                const leftPct = (cue.startTime / sourceDur) * 100;
                const widthPct = ((cue.endTime - cue.startTime) / sourceDur) * 100;
                const isSel = cue.id === selectedSubtitleId;
                return (
                  <button
                    key={cue.id}
                    type="button"
                    onClick={() => {
                      onSelectSubtitle(cue.id);
                      onSeekSourceTime(cue.startTime + 0.15);
                    }}
                    style={{ left: `${leftPct}%`, width: `${Math.max(2, widthPct)}%` }}
                    className={`absolute top-1 bottom-1 flex items-center overflow-hidden rounded border border-[#49423A] bg-[#2D2925] px-2 text-left text-[10px] text-[#F2EDE4] hover:border-[#E8B949] ${
                      isSel ? 'ring-2 ring-[#E8B949]' : ''
                    }`}
                  >
                    <span className="truncate">{cue.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

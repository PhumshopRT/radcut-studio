import type { AspectRatio } from '../types/project';
import { BookIcon, DownloadIcon, FilmIcon, SlidersIcon } from './Icons';

interface TopBarProps {
  title: string;
  aspectRatio: AspectRatio;
  hasApiKey: boolean;
  onTitleChange: (nextTitle: string) => void;
  onAspectChange: (ratio: AspectRatio) => void;
  onOpenSkill: () => void;
  onOpenSettings: () => void;
  onOpenExport: () => void;
}

export function TopBar({
  title,
  aspectRatio,
  hasApiKey,
  onTitleChange,
  onAspectChange,
  onOpenSkill,
  onOpenSettings,
  onOpenExport,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#342F2A] bg-[#1A1816]">
      <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-5">
        {/* Left: Wordmark + Project Title */}
        <div className="flex w-full min-w-0 items-center gap-3 lg:w-auto lg:min-w-[260px] lg:flex-1">
          <div className="flex shrink-0 items-center gap-2 rounded-lg border border-[#342F2A] bg-[#24211E] px-2.5 py-1.5">
            <FilmIcon className="h-4 w-4 text-[#E8B949]" />
            <span className="text-sm font-bold tracking-tight text-[#F2EDE4]">RadCut</span>
          </div>

          <label htmlFor="project-title-input" className="sr-only">
            ชื่อโปรเจกต์
          </label>
          <input
            id="project-title-input"
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="ตั้งชื่อโปรเจกต์..."
            className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2.5 py-1.5 text-sm font-semibold text-[#F2EDE4] transition-colors hover:border-[#342F2A] focus:border-[#E8B949] focus:bg-[#24211E] focus:outline-none lg:max-w-[340px]"
          />
        </div>

        {/* Right: Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Aspect Ratio Switch */}
          <div
            role="group"
            aria-label="สัดส่วนวิดีโอ"
            className="flex items-center rounded-lg border border-[#342F2A] bg-[#121110] p-1"
          >
            <button
              type="button"
              onClick={() => onAspectChange('9:16')}
              className={`min-h-[36px] rounded-md px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                aspectRatio === '9:16'
                  ? 'bg-[#E8B949] text-[#19150F]'
                  : 'text-[#B3AA9E] hover:text-[#F2EDE4]'
              }`}
              aria-pressed={aspectRatio === '9:16'}
            >
              9:16 แนวตั้ง
            </button>
            <button
              type="button"
              onClick={() => onAspectChange('16:9')}
              className={`min-h-[36px] rounded-md px-2.5 text-xs font-semibold tabular-nums transition-colors ${
                aspectRatio === '16:9'
                  ? 'bg-[#E8B949] text-[#19150F]'
                  : 'text-[#B3AA9E] hover:text-[#F2EDE4]'
              }`}
              aria-pressed={aspectRatio === '16:9'}
            >
              16:9 แนวนอน
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenSkill}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#342F2A] bg-[#24211E] px-3 text-xs font-medium text-[#F2EDE4] transition-colors hover:border-[#49423A] hover:bg-[#2D2925]"
          >
            <BookIcon className="h-4 w-4 text-[#E8B949]" />
            <span>สกิวตัดคลิป</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#342F2A] bg-[#24211E] px-3 text-xs font-medium text-[#F2EDE4] transition-colors hover:border-[#49423A] hover:bg-[#2D2925]"
          >
            <SlidersIcon className="h-4 w-4 text-[#B3AA9E]" />
            <span>ตั้งค่า AI</span>
            <span
              className={`h-2 w-2 rounded-full ${hasApiKey ? 'bg-[#7EB878]' : 'bg-[#887F74]'}`}
              title={hasApiKey ? 'ใส่ API Key แล้ว' : 'ยังไม่ได้ใส่ Gemini API Key'}
            />
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#E8B949] px-3.5 text-xs font-bold text-[#19150F] transition-colors hover:bg-[#F0C65E]"
          >
            <DownloadIcon className="h-4 w-4" />
            <span>Export คลิป</span>
          </button>
        </div>
      </div>
    </header>
  );
}

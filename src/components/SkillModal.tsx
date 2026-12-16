import { useEffect, useState } from 'react';
import {
  MOTION_PALETTE_SWATCHES,
  RADTECH_AI_PROMPT,
  RADTECH_FIXED_SKILL_MARKDOWN,
} from '../skill/radtechSkill';
import { CheckIcon, CloseIcon } from './Icons';

interface SkillModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SkillModal({ isOpen, onClose }: SkillModalProps) {
  const [copied, setCopied] = useState<'skill' | 'prompt' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const copyText = async (text: string, which: 'skill' | 'prompt') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#342F2A] bg-[#1A1816] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 id="skill-modal-title" className="text-base font-bold text-[#F2EDE4]">
              สกิวตัดคลิปตายตัว: radtech-clip-editor
            </h2>
            <p className="text-xs text-[#B3AA9E]">
              บันทึกไว้ในโปรเจกต์ที่ skills/radtech-clip-editor/SKILL.md และใช้กำกับ Gemini AI ทุกครั้ง
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างสกิวตัดคลิป"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#342F2A] bg-[#24211E] text-[#F2EDE4]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Palette Swatches */}
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {MOTION_PALETTE_SWATCHES.map((sw) => (
            <div key={sw.hex} className="rounded-lg border border-[#342F2A] bg-[#121110] p-2">
              <div
                className="mb-1.5 h-6 w-full rounded border border-white/10"
                style={{ backgroundColor: sw.hex }}
              />
              <p className="text-[11px] font-bold text-[#F2EDE4]">{sw.name}</p>
              <p className="font-mono text-[10px] text-[#E8B949]">{sw.hex}</p>
              <p className="mt-0.5 text-[10px] text-[#887F74]">{sw.role}</p>
            </div>
          ))}
        </div>

        {/* Skill Content */}
        <div className="mb-4 rounded-lg border border-[#342F2A] bg-[#121110] p-3.5">
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#F2EDE4]">
            {RADTECH_FIXED_SKILL_MARKDOWN}
          </pre>
        </div>

        <div className="flex flex-wrap justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyText(RADTECH_FIXED_SKILL_MARKDOWN, 'skill')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#342F2A] bg-[#24211E] px-3.5 text-xs font-semibold text-[#F2EDE4] hover:border-[#E8B949]"
            >
              {copied === 'skill' && <CheckIcon className="h-3.5 w-3.5 text-[#7EB878]" />}
              <span>{copied === 'skill' ? 'คัดลอกสกิวแล้ว' : 'คัดลอกสกิว (Markdown)'}</span>
            </button>
            <button
              type="button"
              onClick={() => copyText(RADTECH_AI_PROMPT, 'prompt')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#342F2A] bg-[#24211E] px-3.5 text-xs font-semibold text-[#E8B949] hover:border-[#E8B949]"
            >
              {copied === 'prompt' && <CheckIcon className="h-3.5 w-3.5 text-[#7EB878]" />}
              <span>{copied === 'prompt' ? 'คัดลอก AI Prompt แล้ว' : 'คัดลอก AI Prompt + Schema'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-lg bg-[#E8B949] px-5 text-xs font-bold text-[#19150F]"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
}

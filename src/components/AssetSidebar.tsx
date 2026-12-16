import { useRef } from 'react';
import type { RadCutProject, StudyAsset } from '../types/project';
import { formatShortClock } from '../engine/timelineMath';
import {
  AlertIcon,
  DocumentIcon,
  FilmIcon,
  PlusIcon,
  ScissorsIcon,
  TrashIcon,
  UploadIcon,
} from './Icons';

interface AssetSidebarProps {
  project: RadCutProject;
  isBusy: boolean;
  busyMessage: string;
  errorMessage: string | null;
  pdfProgress: string | null;
  onUploadVideo: (file: File) => void;
  onUploadStudyFiles: (files: FileList) => void;
  onLoadDemo: () => void;
  onRemoveAsset: (id: string) => void;
  onQuickAddAssetOverlay: (asset: StudyAsset) => void;
  onAutoCutSilence: () => void;
  onRunGeminiAnalysis: () => void;
  onOpenSettings: () => void;
  onClearError: () => void;
}

export function AssetSidebar({
  project,
  isBusy,
  busyMessage,
  errorMessage,
  pdfProgress,
  onUploadVideo,
  onUploadStudyFiles,
  onLoadDemo,
  onRemoveAsset,
  onQuickAddAssetOverlay,
  onAutoCutSilence,
  onRunGeminiAnalysis,
  onOpenSettings,
  onClearError,
}: AssetSidebarProps) {
  const videoInputRef = useRef<HTMLInputElement>(null);
  const studyInputRef = useRef<HTMLInputElement>(null);

  return (
    <aside className="flex flex-col gap-3 rounded-xl border border-[#342F2A] bg-[#1A1816] p-3.5">
      {/* Section 1: Raw Video Input */}
      <section aria-labelledby="video-source-heading">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 id="video-source-heading" className="text-xs font-bold tracking-wide text-[#F2EDE4]">
            1. คลิปสอนจัดท่า (ไม่เกิน 20 นาที)
          </h2>
          <button
            type="button"
            onClick={onLoadDemo}
            disabled={isBusy}
            className="min-h-[32px] rounded-md border border-[#342F2A] bg-[#24211E] px-2.5 text-xs font-medium text-[#E8B949] transition-colors hover:border-[#E8B949] disabled:opacity-50"
          >
            โหลดตัวอย่าง Hand PA
          </button>
        </div>

        <input
          ref={videoInputRef}
          id="video-upload-input"
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadVideo(file);
            e.currentTarget.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => videoInputRef.current?.click()}
          disabled={isBusy}
          className="flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#49423A] bg-[#121110] px-3 py-3 text-center transition-colors hover:border-[#E8B949] hover:bg-[#1E1B18] disabled:opacity-50"
        >
          <UploadIcon className="h-5 w-5 text-[#E8B949]" />
          <span className="text-xs font-semibold text-[#F2EDE4]">
            {project.videoName ? 'เปลี่ยนไฟล์คลิปวิดีโอ' : 'เลือกคลิปจาก iPad หรือคอมพิวเตอร์'}
          </span>
          <span className="text-[11px] text-[#B3AA9E]">รองรับ .MOV / .MP4 (ไม่อัปโหลดไฟล์ใหญ่ขึ้นเซิร์ฟเวอร์)</span>
        </button>

        {project.videoName && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#342F2A] bg-[#24211E] px-3 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <FilmIcon className="h-4 w-4 shrink-0 text-[#7EB878]" />
              <div className="min-w-0">
                <p className="truncate font-medium text-[#F2EDE4]" title={project.videoName}>
                  {project.videoName}
                </p>
                <p className="tabular-nums text-[11px] text-[#B3AA9E]">
                  ยาว {formatShortClock(project.videoDuration)} • {project.videoWidth}x{project.videoHeight}
                  {project.isDemo ? ' • โหมดตัวอย่าง' : ''}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Study Files (PDF / Images) */}
      <section aria-labelledby="study-files-heading" className="border-t border-[#342F2A] pt-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 id="study-files-heading" className="text-xs font-bold tracking-wide text-[#F2EDE4]">
            2. ไฟล์เรียน / รูปท่าจัด &amp; X-ray ({project.assets.length})
          </h2>
          <button
            type="button"
            onClick={() => studyInputRef.current?.click()}
            disabled={isBusy}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[#342F2A] bg-[#24211E] px-2.5 text-xs font-medium text-[#F2EDE4] transition-colors hover:border-[#E8B949] disabled:opacity-50"
          >
            <PlusIcon className="h-3.5 w-3.5 text-[#E8B949]" />
            <span>เพิ่ม PDF/รูป</span>
          </button>
        </div>

        <input
          ref={studyInputRef}
          id="study-upload-input"
          type="file"
          accept="application/pdf,image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onUploadStudyFiles(e.target.files);
            }
            e.currentTarget.value = '';
          }}
        />

        {pdfProgress && (
          <div className="mb-2 rounded-lg border border-[#E8B949]/40 bg-[#24211E] px-3 py-2 text-xs text-[#E8B949]">
            {pdfProgress}
          </div>
        )}

        {project.assets.length === 0 ? (
          <div className="rounded-lg border border-[#342F2A] bg-[#121110] p-3 text-center">
            <DocumentIcon className="mx-auto mb-1.5 h-5 w-5 text-[#887F74]" />
            <p className="text-xs text-[#B3AA9E]">ยังไม่มีไฟล์ประกอบการเรียน</p>
            <p className="mt-0.5 text-[11px] text-[#887F74]">
              แนบสไลด์ PDF หรือรูปภาพจากเครื่องเพื่อแทรกเป็นกรอบโพลาลอยด์และจุด CR
            </p>
          </div>
        ) : (
          <div className="grid max-h-[240px] grid-cols-2 gap-2 overflow-y-auto pr-1">
            {project.assets.map((asset) => (
              <div
                key={asset.id}
                className="group relative flex flex-col overflow-hidden rounded-lg border border-[#342F2A] bg-[#24211E]"
              >
                <div className="relative aspect-[4/3] w-full bg-[#121110]">
                  <img
                    src={asset.dataUrl}
                    alt={asset.name}
                    width={asset.width}
                    height={asset.height}
                    className="h-full w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveAsset(asset.id)}
                    aria-label={`ลบ ${asset.name}`}
                    className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-md bg-[#121110]/85 text-[#F2EDE4] opacity-90 transition-colors hover:bg-[#D95B46]"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex flex-col gap-1.5 p-2">
                  <p className="truncate text-[11px] font-medium text-[#F2EDE4]" title={asset.name}>
                    {asset.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => onQuickAddAssetOverlay(asset)}
                    className="min-h-[32px] w-full rounded bg-[#2D2925] px-2 text-[11px] font-semibold text-[#E8B949] transition-colors hover:bg-[#3A352F]"
                  >
                    + ใส่ใน Timeline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Smart Cutting & Gemini AI */}
      <section aria-labelledby="smart-actions-heading" className="border-t border-[#342F2A] pt-3">
        <h2 id="smart-actions-heading" className="mb-2 text-xs font-bold tracking-wide text-[#F2EDE4]">
          3. ตัดช่วงเงียบ &amp; สร้างโมชั่นอัตโนมัติ
        </h2>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onAutoCutSilence}
            disabled={isBusy || (!project.videoName && !project.isDemo)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#49423A] bg-[#24211E] px-3 text-xs font-semibold text-[#F2EDE4] transition-colors hover:border-[#7EB878] hover:bg-[#2D2925] disabled:opacity-50"
          >
            <ScissorsIcon className="h-4 w-4 text-[#7EB878]" />
            <span>ตัดช่วงเงียบอัตโนมัติ (ฟรีในเครื่อง)</span>
          </button>

          <button
            type="button"
            onClick={onRunGeminiAnalysis}
            disabled={isBusy}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#E8B949] px-3 text-xs font-bold text-[#19150F] transition-colors hover:bg-[#F0C65E] disabled:opacity-60"
          >
            <span>วิเคราะห์คลิป + สไลด์ด้วย Gemini AI</span>
          </button>
        </div>

        {isBusy && busyMessage && (
          <div className="mt-2.5 rounded-lg border border-[#E8B949]/40 bg-[#24211E] px-3 py-2 text-xs text-[#F2EDE4]">
            <p className="font-semibold text-[#E8B949]">กำลังทำงาน...</p>
            <p className="mt-0.5 text-[11px] text-[#B3AA9E]">{busyMessage}</p>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-2.5 rounded-lg border border-[#D95B46]/60 bg-[#2A1916] px-3 py-2.5 text-xs text-[#F2EDE4]"
          >
            <div className="flex items-start gap-2">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#D95B46]" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#F7D7D1]">ดำเนินการไม่สำเร็จ</p>
                <p className="mt-0.5 text-[11px] text-[#E6B8AF]">{errorMessage}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {errorMessage.includes('API Key') && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="rounded bg-[#E8B949] px-2.5 py-1 text-[11px] font-bold text-[#19150F]"
                    >
                      เปิดหน้าตั้งค่า Key
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClearError}
                    className="rounded border border-[#49423A] px-2.5 py-1 text-[11px] text-[#F2EDE4]"
                  >
                    ปิดข้อความ
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </aside>
  );
}

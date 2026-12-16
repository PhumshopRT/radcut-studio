import { useEffect, useRef, useState } from 'react';
import type { RadCutProject } from '../types/project';
import {
  exportProjectVideo,
  type ExportProgress,
  type ExportResolution,
  type ExportResult,
} from '../engine/videoExporter';
import { CheckIcon, CloseIcon, DownloadIcon, ShareIcon } from './Icons';

interface ExportModalProps {
  isOpen: boolean;
  project: RadCutProject;
  videoFile: File | null;
  videoEl: HTMLVideoElement | null;
  assetImageMap: Map<string, HTMLImageElement>;
  onClose: () => void;
}

export function ExportModal({
  isOpen,
  project,
  videoFile,
  videoEl,
  assetImageMap,
  onClose,
}: ExportModalProps) {
  const [resolution, setResolution] = useState<ExportResolution>('720p');
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExporting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isExporting, onClose]);

  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  if (!isOpen) return null;

  const handleStartExport = async () => {
    setErrorMsg(null);
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
      setResultUrl(null);
    }
    setResult(null);
    setIsExporting(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await exportProjectVideo(
        project,
        videoFile,
        videoEl,
        assetImageMap,
        resolution,
        controller.signal,
        (p) => setProgress(p)
      );
      const url = URL.createObjectURL(res.blob);
      setResult(res);
      setResultUrl(url);
    } catch (err) {
      if (err instanceof Error && err.message === 'EXPORT_ABORTED') {
        setErrorMsg('ยกเลิกการ Export แล้ว');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Export วิดีโอไม่สำเร็จ');
      }
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  };

  const handleDownload = () => {
    if (!result || !resultUrl) return;
    const a = document.createElement('a');
    a.href = resultUrl;
    const safeName = (project.specs.projectionName || 'radtech_clip').replace(/[^a-zA-Z0-9ก-๙_-]+/g, '_');
    a.download = `${safeName}_RadCut.${result.extension}`;
    a.click();
  };

  const handleShareIpad = async () => {
    if (!result) return;
    const safeName = (project.specs.projectionName || 'radtech_clip').replace(/[^a-zA-Z0-9ก-๙_-]+/g, '_');
    const file = new File([result.blob], `${safeName}_RadCut.${result.extension}`, {
      type: result.mimeType,
    });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: project.title,
        });
      } catch {
        // user dismissed share sheet
      }
    } else {
      handleDownload();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={() => {
        if (!isExporting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[#342F2A] bg-[#1A1816] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="export-modal-title" className="text-base font-bold text-[#F2EDE4]">
            Export คลิปเป็น .MP4 (เรนเดอร์ในเครื่อง)
          </h2>
          <button
            type="button"
            onClick={() => {
              if (isExporting) abortRef.current?.abort();
              else onClose();
            }}
            aria-label="ปิดหน้าต่าง Export"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#342F2A] bg-[#24211E] text-[#F2EDE4]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex flex-col gap-2">
          <p className="text-xs font-medium text-[#B3AA9E]">ความละเอียดในการเรนเดอร์</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isExporting}
              onClick={() => setResolution('720p')}
              className={`min-h-[54px] rounded-lg border p-2.5 text-left text-xs transition-colors ${
                resolution === '720p'
                  ? 'border-[#E8B949] bg-[#24211E] text-[#F2EDE4]'
                  : 'border-[#342F2A] bg-[#121110] text-[#B3AA9E]'
              }`}
            >
              <p className="font-bold text-[#E8B949]">720p (แนะนำสำหรับ iPad)</p>
              <p className="mt-0.5 text-[11px] tabular-nums">เรนเดอร์เร็ว ประหยัดแรม</p>
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={() => setResolution('1080p')}
              className={`min-h-[54px] rounded-lg border p-2.5 text-left text-xs transition-colors ${
                resolution === '1080p'
                  ? 'border-[#E8B949] bg-[#24211E] text-[#F2EDE4]'
                  : 'border-[#342F2A] bg-[#121110] text-[#B3AA9E]'
              }`}
            >
              <p className="font-bold text-[#F2EDE4]">1080p Full HD</p>
              <p className="mt-0.5 text-[11px] tabular-nums">ตัวหนังสือคมชัดสูงสุด</p>
            </button>
          </div>
        </div>

        {isExporting && progress && (
          <div className="mb-4 rounded-lg border border-[#342F2A] bg-[#121110] p-3.5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#E8B949]">{progress.stage}</span>
              <span className="font-bold tabular-nums text-[#F2EDE4]">{progress.percent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#24211E]">
              <div
                className="h-full bg-[#E8B949] transition-all duration-150"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="mb-4 rounded-lg border border-[#D95B46]/60 bg-[#2A1916] p-3 text-xs text-[#F7D7D1]">
            {errorMsg}
          </div>
        )}

        {result && resultUrl && (
          <div className="mb-4 rounded-lg border border-[#7EB878]/50 bg-[#152014] p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#CBE8C8]">
              <CheckIcon className="h-4 w-4 text-[#7EB878]" />
              <span>
                เรนเดอร์สำเร็จ ({(result.blob.size / (1024 * 1024)).toFixed(2)} MB • {result.encoderLabel})
              </span>
            </div>
            <video
              src={resultUrl}
              controls
              playsInline
              className="max-h-[240px] w-full rounded bg-black"
            />
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {isExporting ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="min-h-[44px] rounded-lg border border-[#D95B46] bg-[#2A1916] px-4 text-xs font-semibold text-[#F7D7D1]"
            >
              ยกเลิก Export
            </button>
          ) : (
            <>
              {result && resultUrl && (
                <>
                  <button
                    type="button"
                    onClick={handleShareIpad}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#342F2A] bg-[#24211E] px-4 text-xs font-semibold text-[#F2EDE4]"
                  >
                    <ShareIcon className="h-4 w-4 text-[#E8B949]" />
                    <span>แชร์ / เซฟเข้า iPad</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#7EB878] px-4 text-xs font-bold text-[#101C0F]"
                  >
                    <DownloadIcon className="h-4 w-4" />
                    <span>ดาวน์โหลด .{result.extension}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleStartExport}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#E8B949] px-5 text-xs font-bold text-[#19150F] hover:bg-[#F0C65E]"
              >
                <DownloadIcon className="h-4 w-4" />
                <span>{result ? 'Export ใหม่อีกครั้ง' : 'เริ่มเรนเดอร์วิดีโอ'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

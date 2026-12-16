import { useEffect, useState } from 'react';
import type { RadCutProject } from '../types/project';
import { CloseIcon } from './Icons';

interface SettingsModalProps {
  isOpen: boolean;
  apiKey: string;
  thresholdDb: number;
  minSilenceSec: number;
  project: RadCutProject;
  onSaveSettings: (nextKey: string, nextThresholdDb: number, nextMinSilence: number) => void;
  onImportStoryboardJson: (rawJson: string) => void;
  onClose: () => void;
}

export function SettingsModal({
  isOpen,
  apiKey,
  thresholdDb,
  minSilenceSec,
  project,
  onSaveSettings,
  onImportStoryboardJson,
  onClose,
}: SettingsModalProps) {
  const [draftKey, setDraftKey] = useState(apiKey);
  const [draftDb, setDraftDb] = useState(thresholdDb);
  const [draftSilence, setDraftSilence] = useState(minSilenceSec);
  const [jsonInput, setJsonInput] = useState('');
  const [jsonFeedback, setJsonFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftKey(apiKey);
      setDraftDb(thresholdDb);
      setDraftSilence(minSilenceSec);
      setJsonFeedback(null);
    }
  }, [isOpen, apiKey, thresholdDb, minSilenceSec]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleExportProjectJson = () => {
    const payload = {
      specs: project.specs,
      segments: project.segments,
      overlays: project.overlays,
      subtitles: project.subtitles,
    };
    setJsonInput(JSON.stringify(payload, null, 2));
    setJsonFeedback('ดึง Storyboard JSON ของโปรเจกต์ปัจจุบันออกมาแล้ว');
  };

  const handleApplyJson = () => {
    if (!jsonInput.trim()) {
      setJsonFeedback('กรุณาวางข้อความ JSON ก่อนนำเข้า');
      return;
    }
    try {
      onImportStoryboardJson(jsonInput);
      setJsonFeedback('นำเข้า Storyboard JSON ลงใน Timeline สำเร็จ');
    } catch (err) {
      setJsonFeedback(err instanceof Error ? err.message : 'รูปแบบ JSON ไม่ถูกต้อง');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#342F2A] bg-[#1A1816] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="settings-modal-title" className="text-base font-bold text-[#F2EDE4]">
            ตั้งค่า Gemini AI และระบบตัดช่วงเงียบ
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างตั้งค่า"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#342F2A] bg-[#24211E] text-[#F2EDE4]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Gemini API Key */}
        <div className="mb-4 rounded-lg border border-[#342F2A] bg-[#121110] p-3.5">
          <label htmlFor="gemini-api-key-input" className="mb-1 block text-xs font-bold text-[#E8B949]">
            Gemini API Key (เก็บเฉพาะในเบราว์เซอร์เครื่องนี้เท่านั้น)
          </label>
          <input
            id="gemini-api-key-input"
            type="password"
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            placeholder="AIzaSy..."
            className="min-h-[42px] w-full rounded-lg border border-[#342F2A] bg-[#1A1816] px-3 text-xs text-[#F2EDE4]"
          />
          <p className="mt-1.5 text-[11px] text-[#B3AA9E]">
            สร้าง Key ฟรีได้ที่{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-[#E8B949] underline"
            >
              Google AI Studio
            </a>{' '}
            ใช้สำหรับฟังเสียงอาจารย์ + อ่านสไลด์เพื่อตัดช่วงและสร้างซับอัตโนมัติ (หรือจะใช้ปุ่มตัดช่วงเงียบฟรีโดยไม่ต้องใส่ Key ก็ได้)
          </p>
        </div>

        {/* Silence Detection Parameters */}
        <div className="mb-4 rounded-lg border border-[#342F2A] bg-[#121110] p-3.5">
          <p className="mb-2.5 text-xs font-bold text-[#F2EDE4]">เกณฑ์การตรวจจับช่วงเงียบอัตโนมัติ</p>
          <div className="flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="silence-db-range" className="text-[#B3AA9E]">
                ระดับเสียงที่ถือว่าเงียบ (Threshold)
              </label>
              <span className="tabular-nums text-[#F2EDE4]">{draftDb} dB</span>
            </div>
            <input
              id="silence-db-range"
              type="range"
              min={-50}
              max={-20}
              step={1}
              value={draftDb}
              onChange={(e) => setDraftDb(Number(e.target.value))}
              className="accent-[#E8B949]"
            />

            <div className="mt-1 flex items-center justify-between">
              <label htmlFor="silence-sec-range" className="text-[#B3AA9E]">
                ความยาวความเงียบขั้นต่ำก่อนตัดออก
              </label>
              <span className="tabular-nums text-[#F2EDE4]">{draftSilence.toFixed(1)} วินาที</span>
            </div>
            <input
              id="silence-sec-range"
              type="range"
              min={0.6}
              max={3.0}
              step={0.1}
              value={draftSilence}
              onChange={(e) => setDraftSilence(Number(e.target.value))}
              className="accent-[#E8B949]"
            />
          </div>
        </div>

        {/* Storyboard JSON Import / Export */}
        <div className="mb-4 rounded-lg border border-[#342F2A] bg-[#121110] p-3.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#F2EDE4]">Import / Export Storyboard JSON</p>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={handleExportProjectJson}
                className="min-h-[32px] rounded border border-[#342F2A] bg-[#24211E] px-2.5 text-[11px] text-[#E8B949]"
              >
                ดึง JSON ปัจจุบัน
              </button>
              <button
                type="button"
                onClick={handleApplyJson}
                className="min-h-[32px] rounded bg-[#24211E] border border-[#7EB878]/60 px-2.5 text-[11px] font-semibold text-[#CBE8C8]"
              >
                นำเข้าลง Timeline
              </button>
            </div>
          </div>
          <textarea
            rows={5}
            aria-label="วาง Storyboard JSON ที่นี่"
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder="วาง JSON ตาม Schema ของสกิว radtech-clip-editor เพื่อสร้างการ์ดและซับไตเติลทันที..."
            className="w-full rounded border border-[#342F2A] bg-[#1A1816] p-2.5 font-mono text-[11px] text-[#F2EDE4]"
          />
          {jsonFeedback && <p className="mt-1.5 text-[11px] text-[#E8B949]">{jsonFeedback}</p>}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#342F2A] bg-[#24211E] px-4 text-xs font-medium text-[#F2EDE4]"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveSettings(draftKey.trim(), draftDb, draftSilence);
              onClose();
            }}
            className="min-h-[44px] rounded-lg bg-[#E8B949] px-5 text-xs font-bold text-[#19150F]"
          >
            บันทึกการตั้งค่า
          </button>
        </div>
      </div>
    </div>
  );
}

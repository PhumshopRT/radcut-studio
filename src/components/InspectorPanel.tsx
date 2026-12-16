import { useRef, useState } from 'react';
import type {
  MotionThemeId,
  OverlayItem,
  OverlayKind,
  RadCutProject,
  RadTechSpecs,
  SubtitleCue,
  TechSpecFieldKey,
} from '../types/project';
import {
  FONT_PRESETS,
  QUICK_GOOGLE_FONTS,
  loadGoogleFont,
  registerCustomFontFile,
} from '../engine/fontManager';
import { CrosshairIcon, DocumentIcon, LayersIcon, PlusIcon, TrashIcon, TypeIcon, UploadIcon } from './Icons';

export type InspectorTab = 'specs' | 'overlays' | 'subtitles' | 'fonts';

interface InspectorPanelProps {
  project: RadCutProject;
  activeTab: InspectorTab;
  selectedOverlayId: string | null;
  selectedSubtitleId: string | null;
  currentSourceTime: number;
  onTabChange: (tab: InspectorTab) => void;
  onUpdateSpecs: (patch: Partial<RadTechSpecs>) => void;
  onUpdateMotionStyle: (patch: Partial<RadCutProject['motionStyle']>) => void;
  onUpdateFontConfig: (patch: Partial<RadCutProject['fontConfig']>) => void;
  onSelectOverlay: (id: string | null) => void;
  onAddOverlay: (kind: OverlayKind) => void;
  onUpdateOverlay: (id: string, patch: Partial<OverlayItem>) => void;
  onDeleteOverlay: (id: string) => void;
  onSelectSubtitle: (id: string | null) => void;
  onAddSubtitle: () => void;
  onUpdateSubtitle: (id: string, patch: Partial<SubtitleCue>) => void;
  onDeleteSubtitle: (id: string) => void;
  onImportSrt: (srtText: string) => void;
}

export function InspectorPanel({
  project,
  activeTab,
  selectedOverlayId,
  selectedSubtitleId,
  onTabChange,
  onUpdateSpecs,
  onUpdateMotionStyle,
  onUpdateFontConfig,
  onSelectOverlay,
  onAddOverlay,
  onUpdateOverlay,
  onDeleteOverlay,
  onSelectSubtitle,
  onAddSubtitle,
  onUpdateSubtitle,
  onDeleteSubtitle,
  onImportSrt,
}: InspectorPanelProps) {
  const [googleFontInput, setGoogleFontInput] = useState('');
  const [fontStatus, setFontStatus] = useState<string | null>(null);
  const [fontError, setFontError] = useState<string | null>(null);
  const [fontTarget, setFontTarget] = useState<'headingFont' | 'bodyFont' | 'monoFont'>('headingFont');
  const fontFileRef = useRef<HTMLInputElement>(null);
  const srtFileRef = useRef<HTMLInputElement>(null);

  const selectedOverlay = project.overlays.find((o) => o.id === selectedOverlayId) || project.overlays[0] || null;
  const selectedOverlayAsset = selectedOverlay?.assetId
    ? project.assets.find((a) => a.id === selectedOverlay.assetId)
    : undefined;

  const allAvailableFonts = Array.from(
    new Set([
      ...QUICK_GOOGLE_FONTS,
      'Noto Sans Thai',
      'IBM Plex Mono',
      ...project.fontConfig.customFonts.map((f) => f.family),
    ])
  );

  const handleLoadGoogleFont = async (familyName: string) => {
    setFontError(null);
    setFontStatus(`กำลังโหลดฟอนต์ ${familyName}...`);
    try {
      const entry = await loadGoogleFont(familyName);
      const exists = project.fontConfig.customFonts.some(
        (c) => c.family.toLowerCase() === entry.family.toLowerCase()
      );
      onUpdateFontConfig({
        presetId: 'custom',
        [fontTarget]: entry.family,
        customFonts: exists
          ? project.fontConfig.customFonts
          : [...project.fontConfig.customFonts, entry],
      });
      setFontStatus(`ใช้งานฟอนต์ ${entry.family} แล้ว`);
      setGoogleFontInput('');
    } catch (err) {
      setFontStatus(null);
      setFontError(err instanceof Error ? err.message : 'โหลดฟอนต์ไม่สำเร็จ');
    }
  };

  const handleUploadCustomFont = async (file: File) => {
    setFontError(null);
    setFontStatus(`กำลังติดตั้งฟอนต์ ${file.name}...`);
    try {
      const entry = await registerCustomFontFile(file);
      onUpdateFontConfig({
        presetId: 'custom',
        [fontTarget]: entry.family,
        customFonts: [...project.fontConfig.customFonts, entry],
      });
      setFontStatus(`ติดตั้งและใช้งาน "${entry.family}" เรียบร้อย`);
    } catch (err) {
      setFontStatus(null);
      setFontError(err instanceof Error ? err.message : 'ติดตั้งไฟล์ฟอนต์ไม่สำเร็จ');
    }
  };

  const handleExportSrt = () => {
    const fmt = (sec: number) => {
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = Math.floor(sec % 60);
      const ms = Math.round((sec % 1) * 1000);
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
    };
    const srt = project.subtitles
      .map((c, idx) => `${idx + 1}\n${fmt(c.startTime)} --> ${fmt(c.endTime)}\n${c.text}\n`)
      .join('\n');
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.specs.projectionName.replace(/\s+/g, '_')}_subtitles.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: InspectorTab; label: string; Icon: typeof DocumentIcon }> = [
    { id: 'specs', label: 'ข้อมูลท่า', Icon: DocumentIcon },
    { id: 'overlays', label: 'การ์ด/รูป', Icon: LayersIcon },
    { id: 'subtitles', label: 'ซับไตเติล', Icon: CrosshairIcon },
    { id: 'fonts', label: 'ฟอนต์', Icon: TypeIcon },
  ];

  return (
    <aside className="flex flex-col rounded-xl border border-[#342F2A] bg-[#1A1816]">
      {/* Tab Bar */}
      <div role="tablist" aria-label="ตัวแก้ไขรายละเอียดคลิป" className="grid grid-cols-4 border-b border-[#342F2A] p-1.5 gap-1">
        {tabs.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(id)}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? 'bg-[#E8B949] text-[#19150F]'
                  : 'text-[#B3AA9E] hover:bg-[#24211E] hover:text-[#F2EDE4]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="max-h-[680px] overflow-y-auto p-3.5">
        {/* TAB 1: SPECS */}
        {activeTab === 'specs' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="spec-proj" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  ชื่อท่า (Projection Name)
                </label>
                <input
                  id="spec-proj"
                  type="text"
                  value={project.specs.projectionName}
                  onChange={(e) => onUpdateSpecs({ projectionName: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-sm font-semibold text-[#F2EDE4]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="spec-thai" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  คำอธิบายภาษาไทย
                </label>
                <input
                  id="spec-thai"
                  type="text"
                  value={project.specs.thaiTitle}
                  onChange={(e) => onUpdateSpecs({ thaiTitle: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-xs text-[#F2EDE4]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="spec-region" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  หมวดอวัยวะ (Sticky Tag)
                </label>
                <input
                  id="spec-region"
                  type="text"
                  value={project.specs.region}
                  onChange={(e) => onUpdateSpecs({ region: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-xs text-[#F2EDE4]"
                />
              </div>

              <div>
                <label htmlFor="spec-kvp" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  kVp
                </label>
                <input
                  id="spec-kvp"
                  type="text"
                  value={project.specs.kvp}
                  onChange={(e) => onUpdateSpecs({ kvp: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-xs tabular-nums text-[#F2EDE4]"
                />
              </div>

              <div>
                <label htmlFor="spec-mas" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  mAs
                </label>
                <input
                  id="spec-mas"
                  type="text"
                  value={project.specs.mas}
                  onChange={(e) => onUpdateSpecs({ mas: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-xs tabular-nums text-[#F2EDE4]"
                />
              </div>

              <div>
                <label htmlFor="spec-sid" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  SID
                </label>
                <input
                  id="spec-sid"
                  type="text"
                  value={project.specs.sid}
                  onChange={(e) => onUpdateSpecs({ sid: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-xs tabular-nums text-[#F2EDE4]"
                />
              </div>

              <div>
                <label htmlFor="spec-ir" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  IR Size
                </label>
                <input
                  id="spec-ir"
                  type="text"
                  value={project.specs.irSize}
                  onChange={(e) => onUpdateSpecs({ irSize: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-xs text-[#F2EDE4]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="spec-cr" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  Central Ray (CR)
                </label>
                <input
                  id="spec-cr"
                  type="text"
                  value={project.specs.cr}
                  onChange={(e) => onUpdateSpecs({ cr: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-xs text-[#F2EDE4]"
                />
              </div>

              <div>
                <label htmlFor="spec-grid" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  Grid
                </label>
                <input
                  id="spec-grid"
                  type="text"
                  value={project.specs.grid}
                  onChange={(e) => onUpdateSpecs({ grid: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-xs text-[#F2EDE4]"
                />
              </div>

              <div>
                <label htmlFor="spec-resp" className="mb-1 block text-[11px] font-medium text-[#B3AA9E]">
                  การหายใจ (Respiration)
                </label>
                <input
                  id="spec-resp"
                  type="text"
                  value={project.specs.respiration}
                  onChange={(e) => onUpdateSpecs({ respiration: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-[#342F2A] bg-[#121110] px-3 text-xs text-[#F2EDE4]"
                />
              </div>
            </div>

            {/* Intro / Outro / Sticky toggles */}
            <div className="border-t border-[#342F2A] pt-3">
              <p className="mb-2 text-xs font-bold text-[#F2EDE4]">โครงสร้างหัว-ท้ายคลิป</p>
              <div className="flex flex-col gap-2 text-xs">
                <label htmlFor="toggle-intro" className="flex min-h-[38px] items-center justify-between rounded-lg border border-[#342F2A] bg-[#24211E] px-3">
                  <span>การ์ดเปิดคลิป (Title Intro)</span>
                  <input
                    id="toggle-intro"
                    type="checkbox"
                    checked={project.motionStyle.showIntro}
                    onChange={(e) => onUpdateMotionStyle({ showIntro: e.target.checked })}
                    className="h-4 w-4 accent-[#E8B949]"
                  />
                </label>
                <label htmlFor="toggle-outro" className="flex min-h-[38px] items-center justify-between rounded-lg border border-[#342F2A] bg-[#24211E] px-3">
                  <span>การ์ดสรุปท้ายคลิป (End Cheat Sheet)</span>
                  <input
                    id="toggle-outro"
                    type="checkbox"
                    checked={project.motionStyle.showOutro}
                    onChange={(e) => onUpdateMotionStyle({ showOutro: e.target.checked })}
                    className="h-4 w-4 accent-[#E8B949]"
                  />
                </label>
                <label htmlFor="toggle-sticky" className="flex min-h-[38px] items-center justify-between rounded-lg border border-[#342F2A] bg-[#24211E] px-3">
                  <span>ป้าย Sticky Note ชื่อท่ามุมซ้ายบน</span>
                  <input
                    id="toggle-sticky"
                    type="checkbox"
                    checked={project.motionStyle.showProjectionTag}
                    onChange={(e) => onUpdateMotionStyle({ showProjectionTag: e.target.checked })}
                    className="h-4 w-4 accent-[#E8B949]"
                  />
                </label>
              </div>
            </div>

            {/* Positioning Checklist */}
            <div className="border-t border-[#342F2A] pt-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold text-[#F2EDE4]">เช็กลิสต์ท้ายคลิป</p>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSpecs({
                      positioningNotes: [...project.specs.positioningNotes, 'จุดเช็กการจัดท่าเพิ่มเติม'],
                    })
                  }
                  className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[#342F2A] bg-[#24211E] px-2 text-[11px] text-[#E8B949]"
                >
                  <PlusIcon className="h-3 w-3" />
                  <span>เพิ่มข้อ</span>
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {project.specs.positioningNotes.map((note, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      aria-label={`เช็กลิสต์ข้อที่ ${idx + 1}`}
                      value={note}
                      onChange={(e) => {
                        const next = [...project.specs.positioningNotes];
                        next[idx] = e.target.value;
                        onUpdateSpecs({ positioningNotes: next });
                      }}
                      className="min-h-[38px] flex-1 rounded-lg border border-[#342F2A] bg-[#121110] px-2.5 text-xs text-[#F2EDE4]"
                    />
                    <button
                      type="button"
                      aria-label={`ลบเช็กลิสต์ข้อที่ ${idx + 1}`}
                      onClick={() =>
                        onUpdateSpecs({
                          positioningNotes: project.specs.positioningNotes.filter((_, i) => i !== idx),
                        })
                      }
                      className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[#342F2A] bg-[#24211E] text-[#B3AA9E] hover:text-[#D95B46]"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: OVERLAYS */}
        {activeTab === 'overlays' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onAddOverlay('referenceImage')}
                className="min-h-[40px] rounded-lg border border-[#342F2A] bg-[#24211E] px-2 text-[11px] font-semibold text-[#F3D772] hover:border-[#E8B949]"
              >
                + รูปจากชีท &amp; CR
              </button>
              <button
                type="button"
                onClick={() => onAddOverlay('techSpec')}
                className="min-h-[40px] rounded-lg border border-[#342F2A] bg-[#24211E] px-2 text-[11px] font-semibold text-[#F2EDE4] hover:border-[#E8B949]"
              >
                + การ์ดค่าเทคนิค
              </button>
              <button
                type="button"
                onClick={() => onAddOverlay('keyPoint')}
                className="min-h-[40px] rounded-lg border border-[#342F2A] bg-[#24211E] px-2 text-[11px] font-semibold text-[#C5DFB4] hover:border-[#E8B949]"
              >
                + จุดเช็กจัดท่า
              </button>
              <button
                type="button"
                onClick={() => onAddOverlay('caution')}
                className="min-h-[40px] rounded-lg border border-[#342F2A] bg-[#24211E] px-2 text-[11px] font-semibold text-[#F4A698] hover:border-[#E8B949]"
              >
                + ข้อควรระวัง
              </button>
            </div>

            {project.overlays.length === 0 ? (
              <div className="rounded-lg border border-[#342F2A] bg-[#121110] p-4 text-center text-xs text-[#B3AA9E]">
                ยังไม่มีการ์ดโมชั่น กดปุ่มด้านบนเพื่อเพิ่มตรงตำแหน่งหัวอ่านปัจจุบันได้เลย
              </div>
            ) : (
              <>
                <div className="flex max-h-[150px] flex-col gap-1 overflow-y-auto rounded-lg border border-[#342F2A] bg-[#121110] p-1.5">
                  {project.overlays.map((ov) => {
                    const active = selectedOverlay?.id === ov.id;
                    return (
                      <button
                        key={ov.id}
                        type="button"
                        onClick={() => onSelectOverlay(ov.id)}
                        className={`flex min-h-[36px] items-center justify-between rounded px-2.5 text-left text-xs transition-colors ${
                          active ? 'bg-[#E8B949] font-bold text-[#19150F]' : 'text-[#F2EDE4] hover:bg-[#24211E]'
                        }`}
                      >
                        <span className="truncate">{ov.title || ov.badgeText}</span>
                        <span className="ml-2 shrink-0 text-[10px] tabular-nums opacity-80">
                          {ov.startTime.toFixed(1)}s - {ov.endTime.toFixed(1)}s
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedOverlay && (
                  <div className="flex flex-col gap-2.5 rounded-lg border border-[#342F2A] bg-[#24211E] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#E8B949]">แก้ไขการ์ดที่เลือก</span>
                      <button
                        type="button"
                        onClick={() => onDeleteOverlay(selectedOverlay.id)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded px-2 text-xs text-[#F4A698] hover:bg-[#3A221E]"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        <span>ลบการ์ด</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="ov-start" className="mb-1 block text-[11px] text-[#B3AA9E]">
                          เริ่ม (วินาที)
                        </label>
                        <input
                          id="ov-start"
                          type="number"
                          step="0.1"
                          min={0}
                          value={selectedOverlay.startTime}
                          onChange={(e) => onUpdateOverlay(selectedOverlay.id, { startTime: Number(e.target.value) })}
                          className="min-h-[38px] w-full rounded border border-[#342F2A] bg-[#121110] px-2.5 text-xs tabular-nums text-[#F2EDE4]"
                        />
                      </div>
                      <div>
                        <label htmlFor="ov-end" className="mb-1 block text-[11px] text-[#B3AA9E]">
                          จบ (วินาที)
                        </label>
                        <input
                          id="ov-end"
                          type="number"
                          step="0.1"
                          min={0.5}
                          value={selectedOverlay.endTime}
                          onChange={(e) => onUpdateOverlay(selectedOverlay.id, { endTime: Number(e.target.value) })}
                          className="min-h-[38px] w-full rounded border border-[#342F2A] bg-[#121110] px-2.5 text-xs tabular-nums text-[#F2EDE4]"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ov-badge" className="mb-1 block text-[11px] text-[#B3AA9E]">
                        ป้ายแท็กด้านบน (เช่น CR TARGET / จากสไลด์เรียน)
                      </label>
                      <input
                        id="ov-badge"
                        type="text"
                        value={selectedOverlay.badgeText}
                        onChange={(e) => onUpdateOverlay(selectedOverlay.id, { badgeText: e.target.value })}
                        className="min-h-[38px] w-full rounded border border-[#342F2A] bg-[#121110] px-2.5 text-xs text-[#F2EDE4]"
                      />
                    </div>

                    <div>
                      <label htmlFor="ov-title" className="mb-1 block text-[11px] text-[#B3AA9E]">
                        หัวข้อในการ์ด
                      </label>
                      <input
                        id="ov-title"
                        type="text"
                        value={selectedOverlay.title}
                        onChange={(e) => onUpdateOverlay(selectedOverlay.id, { title: e.target.value })}
                        className="min-h-[38px] w-full rounded border border-[#342F2A] bg-[#121110] px-2.5 text-xs text-[#F2EDE4]"
                      />
                    </div>

                    <div>
                      <label htmlFor="ov-body" className="mb-1 block text-[11px] text-[#B3AA9E]">
                        รายละเอียดสั้นๆ
                      </label>
                      <input
                        id="ov-body"
                        type="text"
                        value={selectedOverlay.body}
                        onChange={(e) => onUpdateOverlay(selectedOverlay.id, { body: e.target.value })}
                        className="min-h-[38px] w-full rounded border border-[#342F2A] bg-[#121110] px-2.5 text-xs text-[#F2EDE4]"
                      />
                    </div>

                    {selectedOverlay.kind === 'techSpec' && (
                      <div>
                        <label htmlFor="ov-hl-field" className="mb-1 block text-[11px] text-[#B3AA9E]">
                          แถบเหลืองไฮไลต์ค่า
                        </label>
                        <select
                          id="ov-hl-field"
                          value={selectedOverlay.highlightField || ''}
                          onChange={(e) =>
                            onUpdateOverlay(selectedOverlay.id, {
                              highlightField: (e.target.value || undefined) as TechSpecFieldKey | undefined,
                            })
                          }
                          className="min-h-[38px] w-full rounded border border-[#342F2A] bg-[#121110] px-2.5 text-xs text-[#F2EDE4]"
                        >
                          <option value="">ไม่เน้นเฉพาะ</option>
                          <option value="kvp">kVp</option>
                          <option value="mas">mAs</option>
                          <option value="sid">SID</option>
                          <option value="cr">Central Ray (CR)</option>
                          <option value="irSize">IR Size</option>
                        </select>
                      </div>
                    )}

                    {selectedOverlay.kind === 'referenceImage' && (
                      <div className="border-t border-[#342F2A] pt-2.5">
                        <label htmlFor="ov-asset-select" className="mb-1 block text-[11px] text-[#B3AA9E]">
                          เลือกรูปจากไฟล์เรียน
                        </label>
                        <select
                          id="ov-asset-select"
                          value={selectedOverlay.assetId || ''}
                          onChange={(e) => onUpdateOverlay(selectedOverlay.id, { assetId: e.target.value || undefined })}
                          className="mb-2 min-h-[38px] w-full rounded border border-[#342F2A] bg-[#121110] px-2.5 text-xs text-[#F2EDE4]"
                        >
                          <option value="">ยังไม่เลือกรูป</option>
                          {project.assets.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>

                        {selectedOverlayAsset && (
                          <div>
                            <p className="mb-1 text-[11px] text-[#E8B949]">
                              จิ้มบนภาพเพื่อย้ายเป้า CR Target ({Math.round((selectedOverlay.pinX ?? 0.5) * 100)}%,{' '}
                              {Math.round((selectedOverlay.pinY ?? 0.5) * 100)}%)
                            </p>
                            <button
                              type="button"
                              onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const px = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
                                const py = Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / rect.height));
                                onUpdateOverlay(selectedOverlay.id, {
                                  pinX: Number(px.toFixed(2)),
                                  pinY: Number(py.toFixed(2)),
                                });
                              }}
                              className="relative block w-full overflow-hidden rounded-lg border border-[#342F2A] bg-[#121110]"
                            >
                              <img
                                src={selectedOverlayAsset.dataUrl}
                                alt={selectedOverlayAsset.name}
                                className="max-h-[190px] w-full object-contain"
                              />
                              <span
                                className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#C94A38] bg-[#F3D772]/35"
                                style={{
                                  left: `${(selectedOverlay.pinX ?? 0.5) * 100}%`,
                                  top: `${(selectedOverlay.pinY ?? 0.5) * 100}%`,
                                }}
                              />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 3: SUBTITLES */}
        {activeTab === 'subtitles' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onAddSubtitle}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#E8B949] px-3 text-xs font-bold text-[#19150F]"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>เพิ่มซับตรงหัวอ่าน</span>
              </button>

              <div className="flex items-center gap-1.5">
                <input
                  ref={srtFileRef}
                  type="file"
                  accept=".srt,text/plain"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportSrt(await file.text());
                    e.currentTarget.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => srtFileRef.current?.click()}
                  className="min-h-[36px] rounded-lg border border-[#342F2A] bg-[#24211E] px-2.5 text-[11px] text-[#F2EDE4] hover:border-[#E8B949]"
                >
                  นำเข้า .SRT
                </button>
                <button
                  type="button"
                  onClick={handleExportSrt}
                  disabled={project.subtitles.length === 0}
                  className="min-h-[36px] rounded-lg border border-[#342F2A] bg-[#24211E] px-2.5 text-[11px] text-[#F2EDE4] hover:border-[#E8B949] disabled:opacity-50"
                >
                  ส่งออก .SRT
                </button>
              </div>
            </div>

            <label
              htmlFor="auto-kw-highlight"
              className="flex min-h-[38px] items-center justify-between rounded-lg border border-[#342F2A] bg-[#24211E] px-3 text-xs"
            >
              <span>ไฮไลต์คำศัพท์รังสีฯ สีเหลืองอัตโนมัติ</span>
              <input
                id="auto-kw-highlight"
                type="checkbox"
                checked={project.motionStyle.autoHighlightKeywords}
                onChange={(e) => onUpdateMotionStyle({ autoHighlightKeywords: e.target.checked })}
                className="h-4 w-4 accent-[#E8B949]"
              />
            </label>

            {project.subtitles.length === 0 ? (
              <div className="rounded-lg border border-[#342F2A] bg-[#121110] p-4 text-center text-xs text-[#B3AA9E]">
                ยังไม่มีซับไตเติล สามารถสั่ง Gemini ถอดเสียงให้ หรือกดเพิ่มซับเองได้เลย
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {project.subtitles.map((cue, idx) => {
                  const isSel = cue.id === selectedSubtitleId;
                  return (
                    <div
                      key={cue.id}
                      onClick={() => onSelectSubtitle(cue.id)}
                      className={`rounded-lg border p-2.5 ${
                        isSel
                          ? 'border-[#E8B949] bg-[#24211E]'
                          : 'border-[#342F2A] bg-[#121110]'
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                          <span className="font-bold text-[#E8B949]">#{idx + 1}</span>
                          <input
                            type="number"
                            step="0.1"
                            aria-label={`เวลาเริ่มซับที่ ${idx + 1}`}
                            value={cue.startTime}
                            onChange={(e) => onUpdateSubtitle(cue.id, { startTime: Number(e.target.value) })}
                            className="w-16 rounded border border-[#342F2A] bg-[#1A1816] px-1.5 py-1 text-[11px] text-[#F2EDE4]"
                          />
                          <span className="text-[#887F74]">ถึง</span>
                          <input
                            type="number"
                            step="0.1"
                            aria-label={`เวลาจบซับที่ ${idx + 1}`}
                            value={cue.endTime}
                            onChange={(e) => onUpdateSubtitle(cue.id, { endTime: Number(e.target.value) })}
                            className="w-16 rounded border border-[#342F2A] bg-[#1A1816] px-1.5 py-1 text-[11px] text-[#F2EDE4]"
                          />
                        </div>
                        <button
                          type="button"
                          aria-label={`ลบซับที่ ${idx + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSubtitle(cue.id);
                          }}
                          className="flex h-7 w-7 items-center justify-center rounded text-[#B3AA9E] hover:text-[#D95B46]"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        aria-label={`ข้อความซับที่ ${idx + 1}`}
                        value={cue.text}
                        onChange={(e) => onUpdateSubtitle(cue.id, { text: e.target.value })}
                        className="w-full rounded border border-[#342F2A] bg-[#1A1816] px-2.5 py-1.5 text-xs text-[#F2EDE4]"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: FONTS & STYLE */}
        {activeTab === 'fonts' && (
          <div className="flex flex-col gap-3.5">
            {/* Presets */}
            <div>
              <p className="mb-2 text-xs font-bold text-[#F2EDE4]">คู่ฟอนต์แนะนำ (ไทย + อังกฤษ)</p>
              <div className="grid grid-cols-1 gap-1.5">
                {FONT_PRESETS.map((preset) => {
                  const active = project.fontConfig.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateFontConfig({
                          presetId: preset.id,
                          headingFont: preset.headingFont,
                          bodyFont: preset.bodyFont,
                          monoFont: preset.monoFont,
                        })
                      }
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#E8B949] bg-[#24211E]'
                          : 'border-[#342F2A] bg-[#121110] hover:border-[#49423A]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#F2EDE4]" style={{ fontFamily: preset.headingFont }}>
                        {preset.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#B3AA9E]">{preset.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Individual Font Pickers */}
            <div className="grid grid-cols-1 gap-2 border-t border-[#342F2A] pt-3">
              <div>
                <label htmlFor="font-heading-sel" className="mb-1 block text-[11px] text-[#B3AA9E]">
                  ฟอนต์หัวข้อการ์ด (Heading)
                </label>
                <select
                  id="font-heading-sel"
                  value={project.fontConfig.headingFont}
                  onChange={(e) => onUpdateFontConfig({ presetId: 'custom', headingFont: e.target.value })}
                  className="min-h-[38px] w-full rounded border border-[#342F2A] bg-[#121110] px-2.5 text-xs text-[#F2EDE4]"
                >
                  {allAvailableFonts.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="font-body-sel" className="mb-1 block text-[11px] text-[#B3AA9E]">
                  ฟอนต์ซับไตเติล &amp; เนื้อหา (Body)
                </label>
                <select
                  id="font-body-sel"
                  value={project.fontConfig.bodyFont}
                  onChange={(e) => onUpdateFontConfig({ presetId: 'custom', bodyFont: e.target.value })}
                  className="min-h-[38px] w-full rounded border border-[#342F2A] bg-[#121110] px-2.5 text-xs text-[#F2EDE4]"
                >
                  {allAvailableFonts.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Load Google Font or Upload .TTF/.OTF/.WOFF2 */}
            <div className="rounded-lg border border-[#342F2A] bg-[#121110] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#E8B949]">โหลดฟอนต์จากเว็บ / อัปโหลดไฟล์</p>
                <select
                  aria-label="กำหนดตำแหน่งที่จะใช้ฟอนต์ใหม่"
                  value={fontTarget}
                  onChange={(e) => setFontTarget(e.target.value as 'headingFont' | 'bodyFont' | 'monoFont')}
                  className="rounded border border-[#342F2A] bg-[#24211E] px-2 py-1 text-[11px] text-[#F2EDE4]"
                >
                  <option value="headingFont">ใส่ที่หัวข้อ</option>
                  <option value="bodyFont">ใส่ที่ซับ/เนื้อหา</option>
                  <option value="monoFont">ใส่ที่ตัวเลขค่าเทคนิค</option>
                </select>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  aria-label="ชื่อฟอนต์จาก Google Fonts"
                  value={googleFontInput}
                  onChange={(e) => setGoogleFontInput(e.target.value)}
                  placeholder="พิมพ์ชื่อ Google Font เช่น Bai Jamjuree..."
                  className="min-h-[38px] flex-1 rounded border border-[#342F2A] bg-[#1A1816] px-2.5 text-xs text-[#F2EDE4]"
                />
                <button
                  type="button"
                  onClick={() => handleLoadGoogleFont(googleFontInput)}
                  className="min-h-[38px] rounded bg-[#E8B949] px-3 text-xs font-bold text-[#19150F]"
                >
                  โหลด
                </button>
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                {['Bai Jamjuree', 'K2D', 'Mali', 'Pridi', 'Chonburi', 'Chakra Petch'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleLoadGoogleFont(chip)}
                    className="rounded border border-[#342F2A] bg-[#24211E] px-2 py-1 text-[10px] text-[#B3AA9E] hover:border-[#E8B949] hover:text-[#F2EDE4]"
                  >
                    + {chip}
                  </button>
                ))}
              </div>

              <input
                ref={fontFileRef}
                type="file"
                accept=".ttf,.otf,.woff,.woff2"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadCustomFont(file);
                  e.currentTarget.value = '';
                }}
              />

              <button
                type="button"
                onClick={() => fontFileRef.current?.click()}
                className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#49423A] bg-[#1A1816] px-3 text-xs font-medium text-[#F2EDE4] hover:border-[#E8B949]"
              >
                <UploadIcon className="h-3.5 w-3.5 text-[#E8B949]" />
                <span>อัปโหลดฟอนต์เอง (.ttf / .otf / .woff2)</span>
              </button>

              {fontStatus && <p className="mt-2 text-[11px] text-[#7EB878]">{fontStatus}</p>}
              {fontError && <p className="mt-2 text-[11px] text-[#D95B46]">{fontError}</p>}
            </div>

            {/* Motion Style Controls */}
            <div className="border-t border-[#342F2A] pt-3">
              <p className="mb-2 text-xs font-bold text-[#F2EDE4]">สไตล์กระดาษและโมชั่นกราฟิก</p>
              <div className="mb-2.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'craftPaper', name: 'Craft Paper' },
                    { id: 'cleanEditorial', name: 'Clean Cream' },
                    { id: 'warmMinimal', name: 'Warm Minimal' },
                  ] as Array<{ id: MotionThemeId; name: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateMotionStyle({ theme: t.id })}
                    className={`min-h-[38px] rounded-lg border px-2 text-[11px] font-semibold ${
                      project.motionStyle.theme === t.id
                        ? 'border-[#E8B949] bg-[#E8B949] text-[#19150F]'
                        : 'border-[#342F2A] bg-[#121110] text-[#B3AA9E]'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>

              <label
                htmlFor="tilt-toggle"
                className="mb-2 flex min-h-[38px] items-center justify-between rounded-lg border border-[#342F2A] bg-[#24211E] px-3 text-xs"
              >
                <span>เอียงกระดาษเล็กน้อย (Hand-placed Tilt)</span>
                <input
                  id="tilt-toggle"
                  type="checkbox"
                  checked={project.motionStyle.paperTilt}
                  onChange={(e) => onUpdateMotionStyle({ paperTilt: e.target.checked })}
                  className="h-4 w-4 accent-[#E8B949]"
                />
              </label>

              <div className="flex flex-col gap-2 text-xs">
                <label className="flex items-center justify-between">
                  <span className="text-[#B3AA9E]">ความเด้งของ Spring Motion</span>
                  <span className="tabular-nums text-[#F2EDE4]">{project.motionStyle.snappiness.toFixed(2)}x</span>
                </label>
                <input
                  type="range"
                  min={0.6}
                  max={1.3}
                  step={0.05}
                  value={project.motionStyle.snappiness}
                  onChange={(e) => onUpdateMotionStyle({ snappiness: Number(e.target.value) })}
                  className="accent-[#E8B949]"
                />

                <label className="flex items-center justify-between">
                  <span className="text-[#B3AA9E]">ขนาดตัวอักษรซับไตเติล</span>
                  <span className="tabular-nums text-[#F2EDE4]">{Math.round(project.motionStyle.subtitleScale * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={0.85}
                  max={1.25}
                  step={0.05}
                  value={project.motionStyle.subtitleScale}
                  onChange={(e) => onUpdateMotionStyle({ subtitleScale: Number(e.target.value) })}
                  className="accent-[#E8B949]"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

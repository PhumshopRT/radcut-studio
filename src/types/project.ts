export type AspectRatio = '9:16' | '16:9';

export type SegmentKind = 'speech' | 'silence' | 'offtopic';

export interface CutSegment {
  id: string;
  start: number; // seconds in source video
  end: number;   // seconds in source video
  keep: boolean;
  label: string;
  kind: SegmentKind;
}

export interface StudyAsset {
  id: string;
  name: string;
  kind: 'pdf-page' | 'image';
  pageNumber?: number;
  dataUrl: string;
  width: number;
  height: number;
  extractedText?: string;
}

export interface RadTechSpecs {
  projectionName: string;
  thaiTitle: string;
  region: string;
  kvp: string;
  mas: string;
  sid: string;
  cr: string;
  irSize: string;
  grid: string;
  respiration: string;
  positioningNotes: string[];
}

export type OverlayKind = 'referenceImage' | 'techSpec' | 'keyPoint' | 'caution';

export type TechSpecFieldKey = 'kvp' | 'mas' | 'sid' | 'cr' | 'irSize' | 'grid' | 'respiration';

export interface OverlayItem {
  id: string;
  kind: OverlayKind;
  startTime: number; // source video time (seconds)
  endTime: number;   // source video time (seconds)
  title: string;
  body: string;
  badgeText: string;
  assetId?: string;
  pinX?: number; // 0..1 normalized inside image frame
  pinY?: number; // 0..1 normalized inside image frame
  highlightField?: TechSpecFieldKey;
}

export interface SubtitleCue {
  id: string;
  startTime: number; // source video time (seconds)
  endTime: number;   // source video time (seconds)
  text: string;
  keywords?: string[];
}

export interface CustomFontEntry {
  id: string;
  family: string;
  fileName: string;
  source: 'google' | 'file';
}

export interface FontConfig {
  presetId: string;
  headingFont: string;
  bodyFont: string;
  monoFont: string;
  customFonts: CustomFontEntry[];
}

export type MotionThemeId = 'craftPaper' | 'cleanEditorial' | 'warmMinimal';

export interface MotionStyleConfig {
  theme: MotionThemeId;
  snappiness: number; // 0.6 .. 1.3
  paperTilt: boolean;
  showIntro: boolean;
  introDuration: number;
  showOutro: boolean;
  outroDuration: number;
  showProjectionTag: boolean;
  autoHighlightKeywords: boolean;
  subtitleScale: number; // 0.85 .. 1.25
}

export interface RadCutProject {
  id: string;
  title: string;
  isDemo: boolean;
  aspectRatio: AspectRatio;
  videoName: string;
  videoDuration: number;
  videoWidth: number;
  videoHeight: number;
  waveformPeaks: number[];
  segments: CutSegment[];
  assets: StudyAsset[];
  specs: RadTechSpecs;
  overlays: OverlayItem[];
  subtitles: SubtitleCue[];
  fontConfig: FontConfig;
  motionStyle: MotionStyleConfig;
}

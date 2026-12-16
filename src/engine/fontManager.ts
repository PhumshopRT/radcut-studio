import type { CustomFontEntry, FontConfig } from '../types/project';

export interface FontPreset {
  id: string;
  name: string;
  description: string;
  headingFont: string;
  bodyFont: string;
  monoFont: string;
}

export const FONT_PRESETS: FontPreset[] = [
  {
    id: 'editorial-craft',
    name: 'Editorial Craft',
    description: 'Anuphan + IBM Plex Sans Thai + IBM Plex Mono (คมชัดสไตล์สารคดี)',
    headingFont: 'Anuphan',
    bodyFont: 'IBM Plex Sans Thai',
    monoFont: 'IBM Plex Mono',
  },
  {
    id: 'modern-clinic',
    name: 'Modern Clinic',
    description: 'Prompt + Noto Sans Thai + IBM Plex Mono (สมส่วน อ่านง่ายบน iPad)',
    headingFont: 'Prompt',
    bodyFont: 'Noto Sans Thai',
    monoFont: 'IBM Plex Mono',
  },
  {
    id: 'warm-study',
    name: 'Warm Study',
    description: 'Mitr + IBM Plex Sans Thai + Space Mono (อบอุ่นเหมือนสมุดโน้ตจดเลคเชอร์)',
    headingFont: 'Mitr',
    bodyFont: 'IBM Plex Sans Thai',
    monoFont: 'Space Mono',
  },
  {
    id: 'sharp-technical',
    name: 'Sharp Technical',
    description: 'Chakra Petch + Anuphan + Space Mono (เส้นสายเทคนิคและอุปกรณ์แพทย์)',
    headingFont: 'Chakra Petch',
    bodyFont: 'Anuphan',
    monoFont: 'Space Mono',
  },
];

export const QUICK_GOOGLE_FONTS: string[] = [
  'Anuphan',
  'IBM Plex Sans Thai',
  'Prompt',
  'Mitr',
  'Kanit',
  'Chakra Petch',
  'Bai Jamjuree',
  'K2D',
  'Mali',
  'Pridi',
  'Chonburi',
  'Space Mono',
];

export const DEFAULT_FONT_CONFIG: FontConfig = {
  presetId: FONT_PRESETS[0].id,
  headingFont: FONT_PRESETS[0].headingFont,
  bodyFont: FONT_PRESETS[0].bodyFont,
  monoFont: FONT_PRESETS[0].monoFont,
  customFonts: [],
};

const loadedGoogleFamilies = new Set<string>([
  'Anuphan',
  'IBM Plex Sans Thai',
  'IBM Plex Mono',
  'Prompt',
  'Mitr',
  'Kanit',
  'Chakra Petch',
  'Noto Sans Thai',
  'Space Mono',
]);

function injectGoogleFontCss(url: string, id: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(id);
    if (existing) {
      resolve();
      return;
    }
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = url;
    link.onload = () => resolve();
    link.onerror = () => {
      link.remove();
      reject(new Error('ไม่สามารถโหลดฟอนต์จาก Google Fonts ได้'));
    };
    document.head.appendChild(link);
  });
}

export async function loadGoogleFont(rawFamily: string): Promise<CustomFontEntry> {
  const cleanName = rawFamily.trim().replace(/^["']|["']$/g, '');
  if (!cleanName) {
    throw new Error('กรุณาพิมพ์ชื่อฟอนต์จาก Google Fonts');
  }

  const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const encoded = encodeURIComponent(cleanName).replace(/%20/g, '+');

  if (!loadedGoogleFamilies.has(cleanName)) {
    const weightedUrl = `https://fonts.googleapis.com/css2?family=${encoded}:wght@400;600;700&display=swap`;
    const bareUrl = `https://fonts.googleapis.com/css2?family=${encoded}&display=swap`;

    try {
      await injectGoogleFontCss(weightedUrl, `gfont-${slug}`);
    } catch {
      await injectGoogleFontCss(bareUrl, `gfont-${slug}-base`);
    }
    loadedGoogleFamilies.add(cleanName);
  }

  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`400 24px "${cleanName}"`),
        document.fonts.load(`700 24px "${cleanName}"`),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    // Non-fatal: system fallback covers missing glyphs until loaded
  }

  return {
    id: `gfont-${slug}-${Date.now()}`,
    family: cleanName,
    fileName: 'Google Fonts',
    source: 'google',
  };
}

export async function registerCustomFontFile(file: File): Promise<CustomFontEntry> {
  const validExt = /\.(ttf|otf|woff2|woff)$/i.test(file.name);
  if (!validExt) {
    throw new Error('รองรับเฉพาะไฟล์ฟอนต์ .ttf, .otf, .woff หรือ .woff2 เท่านั้น');
  }

  const baseName = file.name.replace(/\.(ttf|otf|woff2|woff)$/i, '').replace(/["'\\]/g, '').trim();
  const cleanFamily = baseName || `CustomFont-${Date.now()}`;
  const buffer = await file.arrayBuffer();

  const fontFace = new FontFace(cleanFamily, buffer, {
    weight: '400 700',
    style: 'normal',
  });
  const loadedFace = await fontFace.load();
  document.fonts.add(loadedFace);

  return {
    id: `cfont-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    family: cleanFamily,
    fileName: file.name,
    source: 'file',
  };
}

export async function ensureProjectFontsLoaded(config: FontConfig): Promise<void> {
  const families = Array.from(new Set([config.headingFont, config.bodyFont, config.monoFont])).filter(Boolean);
  await Promise.race([
    Promise.all(
      families.flatMap((family) => [
        document.fonts.load(`500 28px "${family}"`).catch(() => []),
        document.fonts.load(`700 36px "${family}"`).catch(() => []),
      ])
    ),
    new Promise((resolve) => setTimeout(resolve, 2000)),
  ]);
}

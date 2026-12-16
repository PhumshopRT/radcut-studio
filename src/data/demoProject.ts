import type { RadCutProject, StudyAsset } from '../types/project';
import { DEFAULT_FONT_CONFIG } from '../engine/fontManager';

function createHandPaXraySvgDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="760" viewBox="0 0 600 760">
  <defs>
    <radialGradient id="bg" cx="50%" cy="48%" r="60%">
      <stop offset="0%" stop-color="#282b2e"/>
      <stop offset="100%" stop-color="#0d0e10"/>
    </radialGradient>
    <linearGradient id="bone" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f2efe9"/>
      <stop offset="100%" stop-color="#b9b5ad"/>
    </linearGradient>
  </defs>
  <rect width="600" height="760" fill="url(#bg)"/>
  <rect x="26" y="26" width="548" height="708" rx="14" fill="none" stroke="#45494e" stroke-width="2" stroke-dasharray="10 8"/>
  <!-- Lead Marker R -->
  <rect x="52" y="54" width="44" height="54" rx="4" fill="#d9d4c9" opacity="0.88"/>
  <text x="74" y="92" font-family="monospace" font-size="34" font-weight="700" text-anchor="middle" fill="#171717">R</text>
  <!-- Soft tissue silhouette -->
  <path d="M225 710 L215 585 L182 490 L110 422 C96 408 112 382 132 394 L196 438 L175 262 C171 236 204 232 210 258 L236 392 L254 176 C256 148 292 148 292 178 L296 368 L320 132 C324 102 362 104 358 134 L344 374 L388 182 C394 156 426 162 420 190 L382 406 L440 278 C452 254 480 268 468 294 L392 498 L368 592 L366 710 Z" fill="#5e656d" opacity="0.28"/>
  <!-- Radius and Ulna -->
  <path d="M236 720 L232 612 C232 595 292 595 296 614 L302 720 Z" fill="url(#bone)" opacity="0.9"/>
  <path d="M312 720 L314 618 C314 605 352 605 352 620 L356 720 Z" fill="url(#bone)" opacity="0.86"/>
  <!-- Carpals cluster -->
  <g fill="url(#bone)" opacity="0.9">
    <ellipse cx="246" cy="574" rx="22" ry="15"/>
    <ellipse cx="288" cy="576" rx="18" ry="14"/>
    <ellipse cx="328" cy="578" rx="17" ry="14"/>
    <ellipse cx="240" cy="542" rx="18" ry="14"/>
    <ellipse cx="276" cy="540" rx="16" ry="14"/>
    <ellipse cx="314" cy="542" rx="18" ry="14"/>
    <ellipse cx="348" cy="548" rx="14" ry="13"/>
  </g>
  <!-- 1st Metacarpal + Thumb -->
  <g fill="url(#bone)" opacity="0.92">
    <rect x="172" y="458" width="22" height="72" rx="9" transform="rotate(-34 183 494)"/>
    <rect x="132" y="408" width="19" height="52" rx="8" transform="rotate(-40 141 434)"/>
    <rect x="104" y="372" width="16" height="36" rx="7" transform="rotate(-42 112 390)"/>
  </g>
  <!-- 2nd Metacarpal + Index -->
  <g fill="url(#bone)" opacity="0.92">
    <rect x="220" y="388" width="20" height="122" rx="8" transform="rotate(-9 230 449)"/>
    <rect x="204" y="302" width="18" height="74" rx="7" transform="rotate(-8 213 339)"/>
    <rect x="195" y="242" width="16" height="48" rx="6" transform="rotate(-7 203 266)"/>
    <rect x="189" y="198" width="14" height="34" rx="6" transform="rotate(-6 196 215)"/>
  </g>
  <!-- 3rd Metacarpal + Middle (3rd MCP at center) -->
  <g fill="url(#bone)" opacity="0.95">
    <rect x="280" y="368" width="21" height="136" rx="8" transform="rotate(-2 290 436)"/>
    <rect x="280" y="274" width="19" height="82" rx="7" transform="rotate(-1 289 315)"/>
    <rect x="280" y="206" width="17" height="56" rx="6"/>
    <rect x="281" y="156" width="15" height="38" rx="6"/>
  </g>
  <!-- 4th Metacarpal + Ring -->
  <g fill="url(#bone)" opacity="0.92">
    <rect x="334" y="384" width="19" height="124" rx="8" transform="rotate(6 343 446)"/>
    <rect x="344" y="294" width="17" height="76" rx="7" transform="rotate(7 352 332)"/>
    <rect x="354" y="232" width="15" height="50" rx="6" transform="rotate(8 361 257)"/>
    <rect x="362" y="188" width="13" height="34" rx="6" transform="rotate(8 368 205)"/>
  </g>
  <!-- 5th Metacarpal + Pinky -->
  <g fill="url(#bone)" opacity="0.9">
    <rect x="380" y="416" width="17" height="102" rx="7" transform="rotate(14 388 467)"/>
    <rect x="404" y="344" width="15" height="58" rx="6" transform="rotate(15 411 373)"/>
    <rect x="422" y="296" width="14" height="38" rx="5" transform="rotate(16 429 315)"/>
    <rect x="434" y="260" width="12" height="28" rx="5" transform="rotate(16 440 274)"/>
  </g>
  <text x="300" y="74" font-family="sans-serif" font-size="22" font-weight="600" text-anchor="middle" fill="#e5e1d8">PA HAND • RADIOGRAPH REF</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function createHandPositioningSvgDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="440" viewBox="0 0 600 440">
  <rect width="600" height="440" fill="#ECE6DA"/>
  <rect x="44" y="44" width="512" height="352" rx="12" fill="#4B5B61" stroke="#2D373B" stroke-width="4"/>
  <!-- Collimation cross -->
  <rect x="150" y="96" width="300" height="248" fill="#DCE8EC" opacity="0.22" stroke="#F3D772" stroke-width="2" stroke-dasharray="8 6"/>
  <line x1="300" y1="84" x2="300" y2="356" stroke="#F3D772" stroke-width="2"/>
  <line x1="138" y1="220" x2="462" y2="220" stroke="#F3D772" stroke-width="2"/>
  <!-- Hand silhouette flat -->
  <path d="M180 392 L195 304 L162 246 C155 232 172 216 184 228 L216 266 L220 156 C220 140 242 140 242 158 L244 236 L274 128 C278 110 302 114 298 134 L286 226 L318 134 C324 118 346 124 340 144 L318 238 L358 176 C366 164 384 174 376 190 L328 292 L310 392 Z" fill="#DFB28E" stroke="#6E4F39" stroke-width="3"/>
  <!-- Marker -->
  <rect x="478" y="64" width="46" height="26" rx="4" fill="#F5F0E6" stroke="#2D373B" stroke-width="2"/>
  <text x="501" y="83" font-family="monospace" font-size="16" font-weight="700" text-anchor="middle" fill="#1C1713">R</text>
  <text x="300" y="422" font-family="sans-serif" font-size="17" font-weight="600" text-anchor="middle" fill="#1C1713">วางฝ่ามือราบแนบ IR • กางนิ้วเล็กน้อย • CR ที่ 3rd MCP</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createDemoAssets(): StudyAsset[] {
  return [
    {
      id: 'demo-asset-xray',
      name: 'Slide_Hand_PA_Xray.svg',
      kind: 'image',
      dataUrl: createHandPaXraySvgDataUrl(),
      width: 600,
      height: 760,
      extractedText: 'Hand PA: 50-55 kVp, 3-4 mAs, SID 100 cm, CR perpendicular to 3rd MCP, IR 24x30 cm Non-Grid.',
    },
    {
      id: 'demo-asset-diagram',
      name: 'Slide_Hand_PA_Positioning.svg',
      kind: 'image',
      dataUrl: createHandPositioningSvgDataUrl(),
      width: 600,
      height: 440,
      extractedText: 'วางฝ่ามือราบแนบแผ่นรับภาพ กางนิ้วออกเล็กน้อยให้ไม่ซ้อนทับ ครอบคลุมปลาย radius และ ulna',
    },
  ];
}

export function createEmptyProject(): RadCutProject {
  return {
    id: `proj-${Date.now()}`,
    title: 'โปรเจกต์ใหม่ - ท่าจัดท่ารังสีเทคนิค',
    isDemo: false,
    aspectRatio: '9:16',
    videoName: '',
    videoDuration: 0,
    videoWidth: 1080,
    videoHeight: 1920,
    waveformPeaks: [],
    segments: [],
    assets: [],
    specs: {
      projectionName: 'PROJECTION NAME',
      thaiTitle: 'ชื่อท่าจัดท่ารังสีเทคนิค',
      region: 'RADIOGRAPHIC POSITIONING',
      kvp: '55 kVp',
      mas: '3.5 mAs',
      sid: '100 cm',
      cr: 'ตั้งฉากแผ่นรับภาพ',
      irSize: '24 x 30 cm',
      grid: 'Non-Grid',
      respiration: 'ไม่ต้องกลั้นหายใจ',
      positioningNotes: [
        'จัดวางอวัยวะแนบแผ่นรับภาพไม่ให้บิดหมุน',
        'เปิดขอบเขตลำแสงคลุมข้อต่อที่เกี่ยวข้อง',
        'วาง Lead Marker R/L ให้เรียบร้อยก่อนฉายรังสี',
      ],
    },
    overlays: [],
    subtitles: [],
    fontConfig: { ...DEFAULT_FONT_CONFIG, customFonts: [] },
    motionStyle: {
      theme: 'craftPaper',
      snappiness: 1.0,
      paperTilt: true,
      showIntro: true,
      introDuration: 2.0,
      showOutro: true,
      outroDuration: 3.0,
      showProjectionTag: true,
      autoHighlightKeywords: true,
      subtitleScale: 1.0,
    },
  };
}

export function createDemoProject(): RadCutProject {
  const assets = createDemoAssets();
  return {
    id: 'demo-hand-pa',
    title: 'HAND PA - ท่าถ่ายภาพรังสีมือมาตรฐาน',
    isDemo: true,
    aspectRatio: '9:16',
    videoName: 'Demo_Hand_PA_Lab.mp4 (ตัวอย่างจำลองในเบราว์เซอร์)',
    videoDuration: 19.5,
    videoWidth: 1080,
    videoHeight: 1920,
    waveformPeaks: [
      0.04, 0.05, 0.03, 0.04, 0.06, 0.55, 0.72, 0.64, 0.48, 0.81, 0.62, 0.44, 0.76, 0.58,
      0.08, 0.05, 0.04, 0.03, 0.65, 0.85, 0.74, 0.52, 0.79, 0.68, 0.49, 0.88, 0.72, 0.54,
      0.66, 0.59, 0.71, 0.45, 0.52, 0.61, 0.07, 0.05,
    ],
    segments: [
      {
        id: 'seg-1',
        start: 0,
        end: 2.2,
        keep: false,
        label: 'ช่วงเงียบ / อาจารย์เดินจัดแผ่น IR',
        kind: 'silence',
      },
      {
        id: 'seg-2',
        start: 2.2,
        end: 7.5,
        keep: true,
        label: 'วางฝ่ามือราบและกางนิ้วบน IR',
        kind: 'speech',
      },
      {
        id: 'seg-3',
        start: 7.5,
        end: 9.2,
        keep: false,
        label: 'ช่วงเงียบ / ขยับหลอดเอกซเรย์',
        kind: 'silence',
      },
      {
        id: 'seg-4',
        start: 9.2,
        end: 18.8,
        keep: true,
        label: 'เล็ง CR ที่ 3rd MCP และบอกค่าเทคนิค',
        kind: 'speech',
      },
    ],
    assets,
    specs: {
      projectionName: 'HAND PA',
      thaiTitle: 'ท่าถ่ายภาพรังสีมือ (PA Projection)',
      region: 'UPPER EXTREMITY',
      kvp: '50-55 kVp',
      mas: '3-4 mAs',
      sid: '100 cm',
      cr: '3rd MCP (ตั้งฉากแผ่นรับภาพ)',
      irSize: '24 x 30 cm (Crosswise)',
      grid: 'Non-Grid (Tabletop)',
      respiration: 'ไม่ต้องกลั้นหายใจ',
      positioningNotes: [
        'วางฝ่ามือราบแนบ IR แขนท่อนล่างอยู่ในแนวเดียวกับข้อมือ',
        'กางนิ้วมือออกเล็กน้อย ไม่ให้เนื้อเยื่ออ่อนซ้อนทับกัน',
        'ภาพต้องครอบคลุมปลายกระดูก radius และ ulna ประมาณ 2.5 cm',
      ],
    },
    overlays: [
      {
        id: 'ov-1',
        kind: 'referenceImage',
        startTime: 2.4,
        endTime: 7.3,
        title: '3rd MCP',
        body: 'โคนนิ้วกลาง • ตั้งฉากแผ่นรับภาพ',
        badgeText: 'CR TARGET',
        assetId: assets[0].id,
        pinX: 0.48,
        pinY: 0.5,
      },
      {
        id: 'ov-2',
        kind: 'keyPoint',
        startTime: 4.5,
        endTime: 7.3,
        title: 'แนวมือและข้อมือไม่บิดหมุน',
        body: 'กางนิ้วออกเล็กน้อย ให้ข้อต่อ MCP เปิดชัด',
        badgeText: 'POSITION CHECK',
      },
      {
        id: 'ov-3',
        kind: 'referenceImage',
        startTime: 9.4,
        endTime: 13.8,
        title: 'ขอบเขตลำแสง (Collimation)',
        body: 'รวมปลาย radius และ ulna บนแผ่น IR',
        badgeText: 'จากสไลด์เรียน',
        assetId: assets[1].id,
        pinX: 0.5,
        pinY: 0.5,
      },
      {
        id: 'ov-4',
        kind: 'techSpec',
        startTime: 12.2,
        endTime: 18.6,
        title: 'ค่าเทคนิคมาตรฐาน',
        body: 'ใช้แผ่นรับภาพวางบนโต๊ะโดยตรง (Non-Grid)',
        badgeText: 'FACTORS',
        highlightField: 'kvp',
      },
      {
        id: 'ov-5',
        kind: 'caution',
        startTime: 14.5,
        endTime: 18.4,
        title: 'ระวังอย่าลืม Marker R/L',
        body: 'และต้องเช็กว่าข้อมือไม่ยกพ้นแผ่น IR',
        badgeText: 'จุดพลาดบ่อย',
      },
    ],
    subtitles: [
      {
        id: 'sub-1',
        startTime: 2.3,
        endTime: 4.8,
        text: 'วางฝ่ามือราบลงบนแผ่นรับภาพ ให้ข้อมือแนบสนิทไม่บิดหมุน',
        keywords: ['แผ่นรับภาพ', 'ไม่บิดหมุน'],
      },
      {
        id: 'sub-2',
        startTime: 4.9,
        endTime: 7.4,
        text: 'กางนิ้วมือทั้งห้าออกเล็กน้อย เพื่อแยกเงาเนื้อเยื่อและข้อต่อ',
        keywords: ['ข้อต่อ'],
      },
      {
        id: 'sub-3',
        startTime: 9.3,
        endTime: 12.6,
        text: 'จัดลำแสงกลาง CR ตั้งฉากลงตรงตำแหน่ง 3rd MCP หรือโคนนิ้วกลาง',
        keywords: ['CR', 'ตั้งฉาก', '3rd MCP', 'โคนนิ้วกลาง'],
      },
      {
        id: 'sub-4',
        startTime: 12.7,
        endTime: 15.8,
        text: 'ตั้งระยะ SID ที่ 100 cm ใช้เทคนิคประมาณ 52 kVp และ 3.5 mAs',
        keywords: ['SID', '100 cm', 'kVp', 'mAs'],
      },
      {
        id: 'sub-5',
        startTime: 15.9,
        endTime: 18.7,
        text: 'เปิดไฟ Collimator ให้ครอบคลุมปลาย radius และ ulna พร้อมวาง Marker',
        keywords: ['Collimator', 'radius', 'ulna'],
      },
    ],
    fontConfig: { ...DEFAULT_FONT_CONFIG, customFonts: [] },
    motionStyle: {
      theme: 'craftPaper',
      snappiness: 1.0,
      paperTilt: true,
      showIntro: true,
      introDuration: 2.0,
      showOutro: true,
      outroDuration: 3.0,
      showProjectionTag: true,
      autoHighlightKeywords: true,
      subtitleScale: 1.0,
    },
  };
}

/**
 * Draws a crisp simulated teaching lab frame so the Hand PA Demo plays and exports
 * smoothly with zero external video file dependencies.
 */
export function drawDemoLabFootageFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sourceTime: number
): void {
  // Warm slate clinic tabletop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#DCD6CA');
  bg.addColorStop(1, '#C9C2B5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const irW = Math.min(width * 0.78, height * 0.62);
  const irH = irW * 1.18;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.04);

  // IR Cassette shadow + slate detector plate
  ctx.fillStyle = 'rgba(20, 18, 15, 0.22)';
  ctx.fillRect(-irW / 2 + 10, -irH / 2 + 14, irW, irH);

  ctx.fillStyle = '#53646B';
  ctx.fillRect(-irW / 2, -irH / 2, irW, irH);
  ctx.strokeStyle = '#9BB0B7';
  ctx.lineWidth = Math.max(4, irW * 0.018);
  ctx.strokeRect(-irW / 2, -irH / 2, irW, irH);

  // R Lead Marker on corner
  ctx.fillStyle = '#F2EDE4';
  ctx.fillRect(-irW / 2 + irW * 0.07, -irH / 2 + irH * 0.07, irW * 0.11, irW * 0.07);
  ctx.fillStyle = '#1E1915';
  ctx.font = `700 ${Math.round(irW * 0.045)}px "IBM Plex Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('R', -irW / 2 + irW * 0.125, -irH / 2 + irH * 0.105);

  // Animate hand settling onto cassette (between 2.2s and 4.5s) and collimator light tightening (9.2s+)
  const settleProgress = Math.max(0, Math.min(1, (sourceTime - 2.0) / 1.8));
  const handOffsetY = (1 - settleProgress) * irH * 0.08;
  const spreadFactor = sourceTime >= 4.5 ? 1 : 0.6 + 0.4 * Math.max(0, (sourceTime - 3.5) / 1.0);

  // Collimation light beam box
  const collScale = sourceTime >= 9.2 ? 0.68 : 0.86;
  const collW = irW * collScale;
  const collH = irH * collScale;
  ctx.fillStyle = 'rgba(255, 250, 232, 0.22)';
  ctx.fillRect(-collW / 2, -collH / 2, collW, collH);
  ctx.strokeStyle = 'rgba(255, 245, 200, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-collW / 2, -collH / 2, collW, collH);

  // Stylized Hand illustration in position
  ctx.save();
  ctx.translate(0, handOffsetY + irH * 0.04);
  const s = irW / 420;
  ctx.scale(s, s);

  ctx.fillStyle = '#D7A37E';
  ctx.strokeStyle = '#875B3E';
  ctx.lineWidth = 3;

  // Wrist + palm + fingers
  ctx.beginPath();
  ctx.moveTo(-44, 190);
  ctx.lineTo(-42, 62);
  ctx.lineTo(-105 * spreadFactor, 12); // thumb
  ctx.quadraticCurveTo(-116 * spreadFactor, -4, -96 * spreadFactor, -10);
  ctx.lineTo(-56, 26);
  ctx.lineTo(-74 * spreadFactor, -106); // index
  ctx.quadraticCurveTo(-74 * spreadFactor, -124, -54 * spreadFactor, -122);
  ctx.lineTo(-32, -26);
  ctx.lineTo(-10, -142); // middle
  ctx.quadraticCurveTo(0, -162, 14, -142);
  ctx.lineTo(14, -28);
  ctx.lineTo(52 * spreadFactor, -118); // ring
  ctx.quadraticCurveTo(68 * spreadFactor, -130, 74 * spreadFactor, -112);
  ctx.lineTo(44, -12);
  ctx.lineTo(94 * spreadFactor, -66); // pinky
  ctx.quadraticCurveTo(108 * spreadFactor, -76, 114 * spreadFactor, -58);
  ctx.lineTo(54, 48);
  ctx.lineTo(44, 190);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Animated collimator crosshair centered on 3rd MCP (0, -24)
  if (sourceTime >= 8.5) {
    const beamAlpha = Math.min(1, (sourceTime - 8.5) / 0.8);
    ctx.strokeStyle = `rgba(34, 28, 22, ${0.65 * beamAlpha})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-140, -24);
    ctx.lineTo(140, -24);
    ctx.moveTo(0, -165);
    ctx.lineTo(0, 140);
    ctx.stroke();

    ctx.fillStyle = `rgba(201, 74, 56, ${0.85 * beamAlpha})`;
    ctx.beginPath();
    ctx.arc(0, -24, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

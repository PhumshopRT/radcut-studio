import { drawDemoLabFootageFrame } from '../data/demoProject';
import { RADTECH_KEYWORDS } from '../skill/radtechSkill';
import type {
  MotionThemeId,
  OverlayItem,
  RadCutProject,
  SubtitleCue,
} from '../types/project';
import {
  getActiveOverlaysAtSourceTime,
  getActiveSubtitleAtSourceTime,
  outputTimeToPhase,
} from './timelineMath';

// ── Easing & Physics ──────────────────────────────────────────────────────────

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function expoOut(t: number): number {
  const x = clamp01(t);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function springOut(t: number, snappiness = 1.0): number {
  const x = clamp01(t);
  if (x === 0) return 0;
  if (x === 1) return 1;
  const c1 = 1.45 * snappiness;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

// ── Theme Tokens ──────────────────────────────────────────────────────────────

interface ThemePalette {
  deskTop: string;
  deskBottom: string;
  paper: string;
  paperBorder: string;
  paperInk: string;
  paperMuted: string;
  stickyYellow: string;
  stickyInk: string;
  terracotta: string;
  terracottaInk: string;
  sage: string;
  sageInk: string;
  subtitleBg: string;
  subtitleInk: string;
  highlightBg: string;
  highlightInk: string;
  shadow: string;
}

function getPalette(theme: MotionThemeId): ThemePalette {
  if (theme === 'cleanEditorial') {
    return {
      deskTop: '#242322',
      deskBottom: '#141312',
      paper: '#FAF9F6',
      paperBorder: '#DFDCD5',
      paperInk: '#181817',
      paperMuted: '#5C5954',
      stickyYellow: '#F5DF7B',
      stickyInk: '#1A1814',
      terracotta: '#C84B37',
      terracottaInk: '#FFFDF9',
      sage: '#CFE2C4',
      sageInk: '#172613',
      subtitleBg: 'rgba(20, 19, 18, 0.90)',
      subtitleInk: '#FAF9F6',
      highlightBg: '#F5DF7B',
      highlightInk: '#181817',
      shadow: 'rgba(10, 10, 10, 0.30)',
    };
  }
  if (theme === 'warmMinimal') {
    return {
      deskTop: '#27201A',
      deskBottom: '#16120E',
      paper: '#F4EFE7',
      paperBorder: '#D5CBBF',
      paperInk: '#211C17',
      paperMuted: '#655B50',
      stickyYellow: '#E8B949',
      stickyInk: '#19150F',
      terracotta: '#BF533F',
      terracottaInk: '#FFF9F4',
      sage: '#C2D4B8',
      sageInk: '#1C2618',
      subtitleBg: 'rgba(24, 20, 17, 0.91)',
      subtitleInk: '#F5F0E7',
      highlightBg: '#E8B949',
      highlightInk: '#19150F',
      shadow: 'rgba(15, 11, 8, 0.28)',
    };
  }
  // craftPaper (Default extracted from reference workflow)
  return {
    deskTop: '#2E241C',
    deskBottom: '#17120E',
    paper: '#F5F0E6',
    paperBorder: '#D6CBB7',
    paperInk: '#1E1915',
    paperMuted: '#5E544B',
    stickyYellow: '#F3D772',
    stickyInk: '#1C1712',
    terracotta: '#C94A38',
    terracottaInk: '#FFF9F2',
    sage: '#C5DFB4',
    sageInk: '#182914',
    subtitleBg: 'rgba(28, 23, 19, 0.92)',
    subtitleInk: '#F7F3EA',
    highlightBg: '#F3D772',
    highlightInk: '#1C1712',
    shadow: 'rgba(18, 13, 9, 0.34)',
  };
}

// ── Thai-Safe Text Segmentation & Wrapping ────────────────────────────────────

let thaiSegmenter: Intl.Segmenter | null = null;
function segmentThaiWords(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    if (!thaiSegmenter) {
      thaiSegmenter = new Intl.Segmenter('th', { granularity: 'word' });
    }
    return Array.from(thaiSegmenter.segment(text), (s) => s.segment);
  }
  return text.split(/(\s+)/);
}

export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  if (!text) return [];
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const tokens = segmentThaiWords(para);
    let current = '';
    for (const token of tokens) {
      const candidate = current + token;
      if (ctx.measureText(candidate).width <= maxWidth || current.trim() === '') {
        current = candidate;
      } else {
        lines.push(current.trimEnd());
        current = token.trimStart();
      }
    }
    if (current.trim().length > 0) {
      lines.push(current.trimEnd());
    }
  }
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawDeskBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  pal: ThemePalette
): void {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
  grad.addColorStop(0, pal.deskTop);
  grad.addColorStop(1, pal.deskBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle warm paper/wood grain dots (low alpha, purely organic texture)
  ctx.fillStyle = 'rgba(255, 244, 224, 0.025)';
  const step = Math.max(24, Math.round(w / 32));
  for (let gx = step; gx < w; gx += step) {
    for (let gy = step; gy < h; gy += step) {
      if (((gx * 13 + gy * 7) % 11) === 0) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }
  }
}

function drawRuledPaperCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  pal: ThemePalette,
  withLines = true
): void {
  ctx.save();
  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 12;
  drawRoundedRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = pal.paper;
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = pal.paperBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (withLines) {
    ctx.save();
    drawRoundedRectPath(ctx, x, y, w, h, r);
    ctx.clip();
    ctx.strokeStyle = 'rgba(130, 114, 96, 0.14)';
    ctx.lineWidth = 1;
    const lineGap = Math.max(26, h / 8);
    for (let ly = y + lineGap * 1.4; ly < y + h - 10; ly += lineGap) {
      ctx.beginPath();
      ctx.moveTo(x + 16, ly);
      ctx.lineTo(x + w - 16, ly);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawMaskedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  lineHeight: number,
  progress: number
): void {
  const p = expoOut(progress);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 12, y - lineHeight * 0.85, 2000, lineHeight * 1.25);
  ctx.clip();
  ctx.globalAlpha = clamp01(p * 1.2);
  ctx.fillText(text, x, y + (1 - p) * lineHeight * 0.65);
  ctx.restore();
}

// ── Motion Block 1: Intro Title Card ──────────────────────────────────────────

function renderIntroPhase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  localTime: number,
  phaseDuration: number,
  project: RadCutProject,
  pal: ThemePalette
): void {
  const u = Math.min(w, h) / 1080;
  const isVertical = h > w;
  drawDeskBackdrop(ctx, w, h, pal);

  const exitFade = localTime > phaseDuration - 0.3
    ? 1 - easeOutCubic((localTime - (phaseDuration - 0.3)) / 0.3)
    : 1;

  const cardEnter = springOut(localTime / 0.45, project.motionStyle.snappiness);
  const tagEnter = springOut((localTime - 0.12) / 0.42, project.motionStyle.snappiness);
  const textEnter = (localTime - 0.18) / 0.5;

  const cardW = isVertical ? w * 0.84 : w * 0.64;
  const cardH = isVertical ? h * 0.36 : h * 0.56;
  const cx = w * 0.5;
  const cy = h * 0.49;

  ctx.save();
  ctx.globalAlpha = exitFade;
  ctx.translate(cx, cy);
  const tilt = project.motionStyle.paperTilt ? -0.016 : 0;
  ctx.rotate(tilt);
  const scale = 0.88 + 0.12 * cardEnter;
  ctx.scale(scale, scale);

  drawRuledPaperCard(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 16 * u, pal, true);

  // Top Yellow Sticky Category Tag
  const tagText = (project.specs.region || 'RADIOLOGIC POSITIONING').toUpperCase();
  ctx.font = `700 ${Math.round(24 * u)}px "${project.fontConfig.monoFont}", monospace`;
  const tagMetrics = ctx.measureText(tagText);
  const tagW = Math.min(cardW * 0.82, tagMetrics.width + 48 * u);
  const tagH = 54 * u;

  ctx.save();
  ctx.translate(-cardW / 2 + 44 * u + tagW / 2, -cardH / 2 - 12 * u);
  ctx.rotate(project.motionStyle.paperTilt ? -0.032 : 0);
  const tagScale = 0.7 + 0.3 * tagEnter;
  ctx.scale(tagScale, tagScale);
  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  drawRoundedRectPath(ctx, -tagW / 2, -tagH / 2, tagW, tagH, 6 * u);
  ctx.fillStyle = pal.stickyYellow;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = pal.stickyInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, 0, 1 * u);
  // Red pin dot
  ctx.fillStyle = pal.terracotta;
  ctx.beginPath();
  ctx.arc(-tagW / 2 + 16 * u, 0, 5 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Projection Title (Heading Font)
  const padX = 52 * u;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = pal.paperInk;
  const titleFontSize = Math.round((isVertical ? 76 : 82) * u);
  ctx.font = `700 ${titleFontSize}px "${project.fontConfig.headingFont}", sans-serif`;
  const titleLines = wrapTextLines(ctx, project.specs.projectionName || 'POSITIONING', cardW - padX * 2).slice(0, 2);
  let cursorY = -cardH / 2 + 128 * u;
  for (let i = 0; i < titleLines.length; i++) {
    drawMaskedLine(ctx, titleLines[i], -cardW / 2 + padX, cursorY, titleFontSize * 1.15, textEnter - i * 0.14);
    cursorY += titleFontSize * 1.12;
  }

  // Thai subtitle
  const subSize = Math.round(36 * u);
  ctx.font = `600 ${subSize}px "${project.fontConfig.bodyFont}", sans-serif`;
  ctx.fillStyle = pal.paperMuted;
  const subLines = wrapTextLines(ctx, project.specs.thaiTitle || '', cardW - padX * 2).slice(0, 2);
  cursorY += 10 * u;
  for (let i = 0; i < subLines.length; i++) {
    drawMaskedLine(ctx, subLines[i], -cardW / 2 + padX, cursorY, subSize * 1.35, textEnter - 0.18 - i * 0.12);
    cursorY += subSize * 1.32;
  }

  // Bottom Spec Pill Bar inside Card
  const specBarY = cardH / 2 - 74 * u;
  const barProg = expoOut((localTime - 0.28) / 0.45);
  ctx.save();
  ctx.globalAlpha = exitFade * barProg;
  drawRoundedRectPath(ctx, -cardW / 2 + padX, specBarY, cardW - padX * 2, 46 * u, 8 * u);
  ctx.fillStyle = '#E8DFCF';
  ctx.fill();
  ctx.fillStyle = pal.paperInk;
  ctx.font = `600 ${Math.round(22 * u)}px "${project.fontConfig.monoFont}", monospace`;
  ctx.textBaseline = 'middle';
  const summaryLine = `${project.specs.kvp}  •  ${project.specs.mas}  •  SID ${project.specs.sid}`;
  ctx.fillText(summaryLine, -cardW / 2 + padX + 18 * u, specBarY + 23 * u, cardW - padX * 2 - 36 * u);
  ctx.restore();

  ctx.restore();
}

// ── Motion Block 2: Sticky Projection Tag ─────────────────────────────────────

function drawStickyProjectionTag(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  videoLocalTime: number,
  project: RadCutProject,
  pal: ThemePalette
): void {
  const u = Math.min(w, h) / 1080;
  const isVertical = h > w;
  const enter = springOut(videoLocalTime / 0.4, project.motionStyle.snappiness);
  const title = (project.specs.projectionName || 'POSITION').toUpperCase();
  const sub = project.specs.cr ? `CR: ${project.specs.cr}` : project.specs.region;

  ctx.font = `700 ${Math.round(25 * u)}px "${project.fontConfig.headingFont}", sans-serif`;
  const titleW = ctx.measureText(title).width;
  ctx.font = `500 ${Math.round(17 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
  const subW = ctx.measureText(sub).width;

  const boxW = Math.min(isVertical ? w * 0.46 : w * 0.23, Math.max(titleW, subW) + 56 * u);
  const boxH = 78 * u;
  const x = 40 * u;
  const y = 38 * u;

  ctx.save();
  ctx.translate(x + boxW / 2, y + boxH / 2);
  ctx.rotate(project.motionStyle.paperTilt ? -0.022 : 0);
  const slideY = (1 - enter) * -32 * u;
  ctx.translate(0, slideY);
  ctx.globalAlpha = clamp01(enter * 1.2);

  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 8 * u);
  ctx.fillStyle = pal.stickyYellow;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Red thumbtack pin
  ctx.fillStyle = pal.terracotta;
  ctx.beginPath();
  ctx.arc(-boxW / 2 + 20 * u, -boxH / 2 + 22 * u, 5.5 * u, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.stickyInk;
  ctx.font = `700 ${Math.round(25 * u)}px "${project.fontConfig.headingFont}", sans-serif`;
  ctx.fillText(title, -boxW / 2 + 34 * u, -12 * u, boxW - 48 * u);

  ctx.fillStyle = 'rgba(28, 23, 18, 0.78)';
  ctx.font = `500 ${Math.round(17 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
  ctx.fillText(sub, -boxW / 2 + 20 * u, 18 * u, boxW - 36 * u);
  ctx.restore();
}

// ── Motion Block 3: Reference Polaroid Card (with CR Reticle) ──────────────────

function drawReferencePolaroid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sourceTime: number,
  overlay: OverlayItem,
  project: RadCutProject,
  assetImageMap: Map<string, HTMLImageElement>,
  pal: ThemePalette
): void {
  const u = Math.min(w, h) / 1080;
  const isVertical = h > w;
  const localT = sourceTime - overlay.startTime;
  const remaining = overlay.endTime - sourceTime;
  const enter = springOut(localT / 0.42, project.motionStyle.snappiness);
  const exit = remaining < 0.24 ? easeOutCubic(remaining / 0.24) : 1;

  // Strictly kept inside top-right <= 24% height (9:16) or right rail >= 73% width (16:9)
  const cardW = isVertical ? w * 0.38 : w * 0.24;
  const framePad = 12 * u;
  const imgW = cardW - framePad * 2;
  const imgH = imgW * 0.78;
  const footerH = 76 * u;
  const cardH = framePad + imgH + footerH;

  const cardX = w - (isVertical ? 38 * u : 40 * u) - cardW;
  const cardY = 38 * u;

  ctx.save();
  ctx.translate(cardX + cardW / 2, cardY + cardH / 2);
  ctx.rotate(project.motionStyle.paperTilt ? 0.024 : 0);
  const scale = (0.86 + 0.14 * enter) * (0.94 + 0.06 * exit);
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp01(enter * 1.3) * exit;

  // Cream Polaroid frame
  drawRuledPaperCard(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 12 * u, pal, false);

  // Dark radiograph / image frame area
  const imgX = -cardW / 2 + framePad;
  const imgY = -cardH / 2 + framePad;
  drawRoundedRectPath(ctx, imgX, imgY, imgW, imgH, 8 * u);
  ctx.fillStyle = '#181A1C';
  ctx.fill();

  const img = overlay.assetId ? assetImageMap.get(overlay.assetId) : undefined;
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    drawRoundedRectPath(ctx, imgX, imgY, imgW, imgH, 8 * u);
    ctx.clip();
    const scaleFit = Math.min(imgW / img.naturalWidth, imgH / img.naturalHeight);
    const dw = img.naturalWidth * scaleFit;
    const dh = img.naturalHeight * scaleFit;
    const dx = imgX + (imgW - dw) / 2;
    const dy = imgY + (imgH - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);

    // Animated CR Reticle Circle
    if (typeof overlay.pinX === 'number' && typeof overlay.pinY === 'number') {
      const rx = imgX + overlay.pinX * imgW;
      const ry = imgY + overlay.pinY * imgH;
      const ringProg = expoOut((localT - 0.18) / 0.45);
      const radius = (20 + (1 - ringProg) * 12) * u;

      ctx.strokeStyle = pal.terracotta;
      ctx.lineWidth = 3.2 * u;
      ctx.beginPath();
      ctx.arc(rx, ry, radius, 0, Math.PI * 2 * ringProg);
      ctx.stroke();

      ctx.strokeStyle = pal.stickyYellow;
      ctx.lineWidth = 1.8 * u;
      ctx.beginPath();
      ctx.moveTo(rx - 12 * u, ry);
      ctx.lineTo(rx + 12 * u, ry);
      ctx.moveTo(rx, ry - 12 * u);
      ctx.lineTo(rx, ry + 12 * u);
      ctx.stroke();

      ctx.fillStyle = pal.terracotta;
      ctx.beginPath();
      ctx.arc(rx, ry, 4 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    ctx.fillStyle = '#8C847A';
    ctx.font = `500 ${Math.round(18 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ยังไม่ได้เลือกรูปประกอบ', imgX + imgW / 2, imgY + imgH / 2);
  }

  // Pinned top badge ("CR TARGET" or "จากสไลด์เรียน")
  const badgeText = (overlay.badgeText || 'REFERENCE').toUpperCase();
  ctx.font = `700 ${Math.round(16 * u)}px "${project.fontConfig.monoFont}", monospace`;
  const bw = Math.min(cardW * 0.82, ctx.measureText(badgeText).width + 24 * u);
  const bh = 30 * u;
  const isCr = /cr|target|ระวัง/i.test(badgeText);
  ctx.save();
  ctx.translate(-cardW / 2 + framePad + bw / 2 + 4 * u, imgY - 2 * u);
  ctx.rotate(project.motionStyle.paperTilt ? -0.036 : 0);
  drawRoundedRectPath(ctx, -bw / 2, -bh / 2, bw, bh, 5 * u);
  ctx.fillStyle = isCr ? pal.terracotta : pal.stickyYellow;
  ctx.fill();
  ctx.fillStyle = isCr ? pal.terracottaInk : pal.stickyInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 0, 1 * u);
  ctx.restore();

  // Caption title & body in Polaroid bottom margin
  const capX = -cardW / 2 + framePad + 2 * u;
  const capY = imgY + imgH + 28 * u;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = pal.paperInk;
  ctx.font = `700 ${Math.round(22 * u)}px "${project.fontConfig.headingFont}", sans-serif`;
  ctx.fillText(overlay.title || project.specs.projectionName, capX, capY, imgW - 4 * u);

  ctx.fillStyle = pal.paperMuted;
  ctx.font = `500 ${Math.round(17 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
  ctx.fillText(overlay.body || '', capX, capY + 26 * u, imgW - 4 * u);

  ctx.restore();
}

// ── Motion Block 4: Tech Spec Index Card ──────────────────────────────────────

function drawTechSpecCard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sourceTime: number,
  overlay: OverlayItem,
  project: RadCutProject,
  hasPolaroidAbove: boolean,
  pal: ThemePalette
): void {
  const u = Math.min(w, h) / 1080;
  const isVertical = h > w;
  const localT = sourceTime - overlay.startTime;
  const remaining = overlay.endTime - sourceTime;
  const enter = springOut(localT / 0.42, project.motionStyle.snappiness);
  const exit = remaining < 0.24 ? easeOutCubic(remaining / 0.24) : 1;

  const rows: Array<{ key: string; label: string; value: string }> = [
    { key: 'kvp', label: 'kVp', value: project.specs.kvp },
    { key: 'mas', label: 'mAs', value: project.specs.mas },
    { key: 'sid', label: 'SID', value: project.specs.sid },
    { key: 'cr', label: 'CR', value: project.specs.cr },
    { key: 'irSize', label: 'IR', value: project.specs.irSize },
  ];

  // When vertical AND Polaroid occupies top-right, render compact horizontal spec ribbon in bottom safe zone (>75%)
  if (isVertical && hasPolaroidAbove) {
    const cardW = w - 84 * u;
    const cardH = 114 * u;
    const cardX = 42 * u;
    const cardY = h - 398 * u;

    ctx.save();
    ctx.translate(cardX + cardW / 2, cardY + cardH / 2);
    ctx.rotate(project.motionStyle.paperTilt ? -0.01 : 0);
    const slideY = (1 - enter) * 24 * u;
    ctx.translate(0, slideY);
    ctx.globalAlpha = clamp01(enter * 1.25) * exit;

    drawRuledPaperCard(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 10 * u, pal, false);

    ctx.fillStyle = pal.terracotta;
    ctx.font = `700 ${Math.round(16 * u)}px "${project.fontConfig.monoFont}", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(overlay.badgeText || 'TECHNICAL FACTORS', -cardW / 2 + 20 * u, -cardH / 2 + 22 * u);

    ctx.fillStyle = pal.paperInk;
    ctx.font = `700 ${Math.round(21 * u)}px "${project.fontConfig.headingFont}", sans-serif`;
    ctx.fillText(overlay.title || 'ค่าเทคนิค', -cardW / 2 + 260 * u, -cardH / 2 + 22 * u, cardW - 285 * u);

    // Compact chip row inside bottom ribbon
    let cx = -cardW / 2 + 18 * u;
    const chipY = -cardH / 2 + 46 * u;
    const chipH = 50 * u;
    const gap = 10 * u;
    const chipWidths = [0.17, 0.16, 0.21, 0.28, 0.18];
    const availW = cardW - 36 * u - gap * (rows.length - 1);

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const cw = availW * chipWidths[i];
      const isHL = overlay.highlightField === r.key;
      drawRoundedRectPath(ctx, cx, chipY, cw, chipH, 7 * u);
      ctx.fillStyle = isHL ? pal.stickyYellow : '#EAE2D4';
      ctx.fill();

      ctx.fillStyle = isHL ? pal.stickyInk : pal.paperMuted;
      ctx.font = `700 ${Math.round(14 * u)}px "${project.fontConfig.monoFont}", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(r.label, cx + cw / 2, chipY + 15 * u);

      ctx.fillStyle = isHL ? pal.stickyInk : pal.paperInk;
      ctx.font = `700 ${Math.round(17 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
      ctx.fillText(r.value, cx + cw / 2, chipY + 36 * u, cw - 10 * u);

      cx += cw + gap;
    }

    ctx.restore();
    return;
  }

  // Vertical alone (Top-Right <= 19% height) OR 16:9 (Right sidebar >= 74% width)
  const cardW = isVertical ? w * 0.46 : w * 0.24;
  const rowH = isVertical ? 38 * u : 40 * u;
  const cardH = 68 * u + rows.length * rowH + 14 * u;

  const cardX = w - (isVertical ? 38 * u : 40 * u) - cardW;
  const cardY = !isVertical && hasPolaroidAbove ? 442 * u : 38 * u;

  ctx.save();
  ctx.translate(cardX + cardW / 2, cardY + cardH / 2);
  ctx.rotate(project.motionStyle.paperTilt ? 0.014 : 0);
  const slideX = (1 - enter) * 28 * u;
  ctx.translate(slideX, 0);
  ctx.globalAlpha = clamp01(enter * 1.25) * exit;

  drawRuledPaperCard(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 12 * u, pal, false);

  // Header strip
  const headX = -cardW / 2 + 20 * u;
  const headY = -cardH / 2 + 24 * u;
  ctx.fillStyle = pal.terracotta;
  ctx.font = `700 ${Math.round(16 * u)}px "${project.fontConfig.monoFont}", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(overlay.badgeText || 'TECHNICAL FACTORS', headX, headY);

  ctx.fillStyle = pal.paperInk;
  ctx.font = `700 ${Math.round(22 * u)}px "${project.fontConfig.headingFont}", sans-serif`;
  ctx.fillText(overlay.title || 'ค่าเทคนิค', headX, headY + 26 * u, cardW - 40 * u);

  let ry = -cardH / 2 + 72 * u;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const isHL = overlay.highlightField === r.key;
    const rowEnter = expoOut((localT - 0.08 - i * 0.05) / 0.3);

    if (isHL) {
      drawRoundedRectPath(ctx, -cardW / 2 + 12 * u, ry, cardW - 24 * u, rowH - 5 * u, 6 * u);
      ctx.fillStyle = pal.stickyYellow;
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(130, 114, 96, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-cardW / 2 + 18 * u, ry + rowH - 5 * u);
      ctx.lineTo(cardW / 2 - 18 * u, ry + rowH - 5 * u);
      ctx.stroke();
    }

    ctx.save();
    ctx.globalAlpha *= clamp01(rowEnter);
    ctx.fillStyle = isHL ? pal.stickyInk : pal.paperMuted;
    ctx.font = `700 ${Math.round(18 * u)}px "${project.fontConfig.monoFont}", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(r.label, -cardW / 2 + 20 * u, ry + (rowH - 5 * u) / 2);

    ctx.fillStyle = isHL ? pal.stickyInk : pal.paperInk;
    ctx.font = `600 ${Math.round(19 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(r.value, cardW / 2 - 20 * u, ry + (rowH - 5 * u) / 2, cardW * 0.68);
    ctx.restore();

    ry += rowH;
  }

  ctx.restore();
}

// ── Motion Block 5: Key Point / Caution Stamp ─────────────────────────────────

function drawKeyPointStamp(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sourceTime: number,
  overlay: OverlayItem,
  project: RadCutProject,
  hasBottomTechRibbon: boolean,
  pal: ThemePalette
): void {
  const u = Math.min(w, h) / 1080;
  const isVertical = h > w;
  const localT = sourceTime - overlay.startTime;
  const remaining = overlay.endTime - sourceTime;
  const enter = springOut(localT / 0.36, project.motionStyle.snappiness);
  const exit = remaining < 0.22 ? easeOutCubic(remaining / 0.22) : 1;

  const isCaution = overlay.kind === 'caution';
  const fillBg = isCaution ? pal.terracotta : pal.sage;
  const ink = isCaution ? pal.terracottaInk : pal.sageInk;

  // Strictly kept below 72% height in 9:16, or <= 26% width bottom-left in 16:9
  const boxW = isVertical ? w * 0.86 : w * 0.24;
  const boxH = 122 * u;
  const boxX = isVertical ? (w - boxW) / 2 : 40 * u;
  const boxY = isVertical ? h - (hasBottomTechRibbon ? 530 * u : 404 * u) : h - 220 * u;

  ctx.save();
  ctx.translate(boxX + boxW / 2, boxY + boxH / 2);
  ctx.rotate(project.motionStyle.paperTilt ? (isCaution ? 0.014 : -0.012) : 0);
  const scale = (0.84 + 0.16 * enter) * (0.94 + 0.06 * exit);
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp01(enter * 1.25) * exit;

  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  drawRoundedRectPath(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 10 * u);
  ctx.fillStyle = fillBg;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Small pill label at top-left with breathing room
  const badge = (overlay.badgeText || (isCaution ? 'ระวัง' : 'CHECK')).toUpperCase();
  ctx.font = `700 ${Math.round(15 * u)}px "${project.fontConfig.monoFont}", monospace`;
  const bw = Math.min(boxW * 0.72, ctx.measureText(badge).width + 22 * u);
  drawRoundedRectPath(ctx, -boxW / 2 + 18 * u, -boxH / 2 + 12 * u, bw, 26 * u, 5 * u);
  ctx.fillStyle = isCaution ? 'rgba(255, 249, 242, 0.22)' : 'rgba(24, 41, 20, 0.14)';
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, -boxW / 2 + 18 * u + bw / 2, -boxH / 2 + 25 * u);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round((isVertical ? 26 : 22) * u)}px "${project.fontConfig.headingFont}", sans-serif`;
  ctx.fillText(overlay.title || '', -boxW / 2 + 18 * u, -boxH / 2 + 60 * u, boxW - 36 * u);

  ctx.font = `500 ${Math.round((isVertical ? 20 : 18) * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
  ctx.globalAlpha *= 0.88;
  ctx.fillText(overlay.body || '', -boxW / 2 + 18 * u, -boxH / 2 + 95 * u, boxW - 36 * u);

  ctx.restore();
}

// ── Motion Block 6: Editorial Subtitles with Auto Keyword Highlight ───────────

function findHighlightSpans(
  line: string,
  keywords: string[]
): Array<{ text: string; highlight: boolean }> {
  if (keywords.length === 0) return [{ text: line, highlight: false }];
  const escaped = keywords
    .map((k) => k.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return [{ text: line, highlight: false }];

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const out: Array<{ text: string; highlight: boolean }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      out.push({ text: line.slice(lastIndex, match.index), highlight: false });
    }
    out.push({ text: match[0], highlight: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < line.length) {
    out.push({ text: line.slice(lastIndex), highlight: false });
  }
  return out.length > 0 ? out : [{ text: line, highlight: false }];
}

function drawEditorialSubtitles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sourceTime: number,
  cue: SubtitleCue,
  project: RadCutProject,
  pal: ThemePalette
): void {
  const u = Math.min(w, h) / 1080;
  const isVertical = h > w;
  const scaleMod = project.motionStyle.subtitleScale || 1.0;
  const fontSize = Math.round((isVertical ? 36 : 34) * u * scaleMod);
  const lineH = fontSize * 1.42;

  ctx.font = `600 ${fontSize}px "${project.fontConfig.bodyFont}", sans-serif`;
  const maxBoxW = isVertical ? w * 0.88 : w * 0.72;
  const lines = wrapTextLines(ctx, cue.text, maxBoxW - 56 * u).slice(0, 3);
  if (lines.length === 0) return;

  const boxW = Math.min(
    maxBoxW,
    Math.max(...lines.map((l) => ctx.measureText(l).width)) + 56 * u
  );
  const boxH = lines.length * lineH + 28 * u;
  const boxX = (w - boxW) / 2;
  const bottomSafe = isVertical ? 115 * u : 58 * u;
  const boxY = h - bottomSafe - boxH;

  const localT = sourceTime - cue.startTime;
  const enter = expoOut(localT / 0.18);

  ctx.save();
  ctx.translate(0, (1 - enter) * 14 * u);
  ctx.globalAlpha = clamp01(enter * 1.3);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 12 * u);
  ctx.fillStyle = pal.subtitleBg;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = 'rgba(245, 240, 230, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const keywords = project.motionStyle.autoHighlightKeywords
    ? Array.from(new Set([...(cue.keywords || []), ...RADTECH_KEYWORDS]))
    : cue.keywords || [];

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i];
    const totalLineW = ctx.measureText(lineText).width;
    let cursorX = w / 2 - totalLineW / 2;
    const centerY = boxY + 14 * u + lineH * (i + 0.5);

    const spans = findHighlightSpans(lineText, keywords);
    for (const span of spans) {
      const spanW = ctx.measureText(span.text).width;
      if (span.highlight) {
        drawRoundedRectPath(
          ctx,
          cursorX - 4 * u,
          centerY - fontSize * 0.62,
          spanW + 8 * u,
          fontSize * 1.24,
          5 * u
        );
        ctx.fillStyle = pal.highlightBg;
        ctx.fill();
        ctx.fillStyle = pal.highlightInk;
      } else {
        ctx.fillStyle = pal.subtitleInk;
      }
      ctx.fillText(span.text, cursorX, centerY);
      cursorX += spanW;
    }
  }

  ctx.restore();
}

// ── Motion Block 7: End Cheat Sheet ───────────────────────────────────────────

function renderOutroPhase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  localTime: number,
  project: RadCutProject,
  assetImageMap: Map<string, HTMLImageElement>,
  pal: ThemePalette
): void {
  const u = Math.min(w, h) / 1080;
  const isVertical = h > w;
  drawDeskBackdrop(ctx, w, h, pal);

  const cardEnter = springOut(localTime / 0.45, project.motionStyle.snappiness);
  const pad = isVertical ? 54 * u : 72 * u;
  const cardW = w - pad * 2;
  const cardH = h - pad * 2;

  ctx.save();
  ctx.translate(w / 2, h / 2);
  const scale = 0.92 + 0.08 * cardEnter;
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp01(cardEnter * 1.2);

  drawRuledPaperCard(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 16 * u, pal, true);

  const leftX = -cardW / 2 + 44 * u;
  const topY = -cardH / 2 + 44 * u;

  // Header Badge
  const badgeText = 'SUMMARY CHEAT SHEET';
  ctx.font = `700 ${Math.round(20 * u)}px "${project.fontConfig.monoFont}", monospace`;
  const bw = ctx.measureText(badgeText).width + 32 * u;
  drawRoundedRectPath(ctx, leftX, topY, bw, 40 * u, 6 * u);
  ctx.fillStyle = pal.stickyYellow;
  ctx.fill();
  ctx.fillStyle = pal.stickyInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, leftX + bw / 2, topY + 20 * u);

  // Main Title
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = pal.paperInk;
  ctx.font = `700 ${Math.round(52 * u)}px "${project.fontConfig.headingFont}", sans-serif`;
  ctx.fillText(project.specs.projectionName, leftX, topY + 104 * u, cardW - 88 * u);

  ctx.fillStyle = pal.paperMuted;
  ctx.font = `600 ${Math.round(28 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
  ctx.fillText(project.specs.thaiTitle, leftX, topY + 144 * u, cardW - 88 * u);

  // Spec Grid
  const specsList = [
    ['kVp', project.specs.kvp],
    ['mAs', project.specs.mas],
    ['SID', project.specs.sid],
    ['CR', project.specs.cr],
    ['IR Size', project.specs.irSize],
    ['Grid', project.specs.grid],
    ['Respiration', project.specs.respiration],
  ];

  const colW = isVertical ? cardW - 88 * u : (cardW - 120 * u) * 0.56;
  let sy = topY + 188 * u;
  const rowGap = isVertical ? 64 * u : 58 * u;

  for (let i = 0; i < specsList.length; i++) {
    const [k, v] = specsList[i];
    const rowAlpha = expoOut((localTime - 0.1 - i * 0.05) / 0.35);
    ctx.save();
    ctx.globalAlpha *= clamp01(rowAlpha);
    drawRoundedRectPath(ctx, leftX, sy, colW, rowGap - 10 * u, 8 * u);
    ctx.fillStyle = i === 3 ? pal.stickyYellow : '#EAE2D4';
    ctx.fill();

    ctx.fillStyle = pal.paperMuted;
    ctx.font = `700 ${Math.round(20 * u)}px "${project.fontConfig.monoFont}", monospace`;
    ctx.textBaseline = 'middle';
    ctx.fillText(k, leftX + 18 * u, sy + (rowGap - 10 * u) / 2);

    ctx.fillStyle = pal.paperInk;
    ctx.font = `600 ${Math.round(22 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(v || '-', leftX + colW - 18 * u, sy + (rowGap - 10 * u) / 2, colW * 0.68);
    ctx.restore();
    sy += rowGap;
  }

  // Positioning Checklist & Optional Reference Thumbnail
  const thumbAsset = project.assets[0];
  const thumbImg = thumbAsset ? assetImageMap.get(thumbAsset.id) : undefined;

  if (isVertical) {
    const notesY = sy + 24 * u;
    ctx.fillStyle = pal.terracotta;
    ctx.font = `700 ${Math.round(20 * u)}px "${project.fontConfig.monoFont}", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('CHECKLIST ก่อนสอบปฏิบัติ', leftX, notesY);

    let ny = notesY + 38 * u;
    const notes = project.specs.positioningNotes.slice(0, 3);
    for (const note of notes) {
      ctx.fillStyle = pal.sage;
      drawRoundedRectPath(ctx, leftX, ny - 16 * u, 28 * u, 28 * u, 6 * u);
      ctx.fill();
      ctx.fillStyle = pal.sageInk;
      ctx.font = `700 ${Math.round(18 * u)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', leftX + 14 * u, ny - 2 * u);

      ctx.fillStyle = pal.paperInk;
      ctx.font = `500 ${Math.round(22 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
      ctx.textAlign = 'left';
      const lines = wrapTextLines(ctx, note, cardW - 140 * u).slice(0, 2);
      for (const l of lines) {
        ctx.fillText(l, leftX + 42 * u, ny);
        ny += 30 * u;
      }
      ny += 12 * u;
    }

    if (thumbImg && thumbImg.complete && thumbImg.naturalWidth > 0) {
      const picY = Math.max(ny + 18 * u, topY + cardH * 0.64);
      const picH = cardH / 2 - 44 * u - picY;
      const picW = cardW - 88 * u;
      if (picH > 120 * u) {
        drawRoundedRectPath(ctx, leftX, picY, picW, picH, 12 * u);
        ctx.fillStyle = '#181A1C';
        ctx.fill();
        const s = Math.min((picW - 24 * u) / thumbImg.naturalWidth, (picH - 24 * u) / thumbImg.naturalHeight);
        const dw = thumbImg.naturalWidth * s;
        const dh = thumbImg.naturalHeight * s;
        ctx.drawImage(thumbImg, leftX + (picW - dw) / 2, picY + (picH - dh) / 2, dw, dh);
      }
    }
  } else {
    const rightX = leftX + colW + 36 * u;
    const rightW = cardW - 88 * u - colW - 36 * u;
    if (thumbImg && thumbImg.complete && thumbImg.naturalWidth > 0) {
      const boxH = cardH * 0.48;
      drawRoundedRectPath(ctx, rightX, topY + 188 * u, rightW, boxH, 10 * u);
      ctx.fillStyle = '#181A1C';
      ctx.fill();
      const s = Math.min((rightW - 16 * u) / thumbImg.naturalWidth, (boxH - 16 * u) / thumbImg.naturalHeight);
      const dw = thumbImg.naturalWidth * s;
      const dh = thumbImg.naturalHeight * s;
      ctx.drawImage(thumbImg, rightX + (rightW - dw) / 2, topY + 188 * u + (boxH - dh) / 2, dw, dh);
    }

    let ny = topY + 188 * u + cardH * 0.48 + 38 * u;
    ctx.fillStyle = pal.terracotta;
    ctx.font = `700 ${Math.round(20 * u)}px "${project.fontConfig.monoFont}", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('CHECKLIST ก่อนสอบปฏิบัติ', rightX, ny);
    ny += 34 * u;
    for (const note of project.specs.positioningNotes.slice(0, 3)) {
      ctx.fillStyle = pal.paperInk;
      ctx.font = `500 ${Math.round(21 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
      const lines = wrapTextLines(ctx, `• ${note}`, rightW).slice(0, 2);
      for (const l of lines) {
        ctx.fillText(l, rightX, ny);
        ny += 28 * u;
      }
      ny += 6 * u;
    }
  }

  ctx.restore();
}

// ── Main Frame Entry Point (Preview + Export share this identically) ──────────

export function renderFrameAtTime(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  outputTime: number,
  project: RadCutProject,
  videoEl: HTMLVideoElement | null,
  assetImageMap: Map<string, HTMLImageElement>,
  skipCuts = true
): void {
  const pal = getPalette(project.motionStyle.theme);
  const phase = outputTimeToPhase(project, outputTime, skipCuts);

  ctx.clearRect(0, 0, width, height);

  if (phase.phase === 'intro') {
    renderIntroPhase(ctx, width, height, phase.localTime, phase.phaseDuration, project, pal);
    return;
  }

  if (phase.phase === 'outro') {
    renderOutroPhase(ctx, width, height, phase.localTime, project, assetImageMap, pal);
    return;
  }

  // Video Phase
  const sourceTime = phase.sourceTime;
  const u = Math.min(width, height) / 1080;

  if (!project.isDemo && videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
    // Aspect-cover draw video onto stage
    ctx.fillStyle = '#0f0e0d';
    ctx.fillRect(0, 0, width, height);
    const scale = Math.max(width / videoEl.videoWidth, height / videoEl.videoHeight);
    const dw = videoEl.videoWidth * scale;
    const dh = videoEl.videoHeight * scale;
    const dx = (width - dw) / 2;
    const dy = (height - dh) / 2;
    ctx.drawImage(videoEl, dx, dy, dw, dh);
  } else {
    drawDemoLabFootageFrame(ctx, width, height, sourceTime);
  }

  // Subtle bottom gradient scrim so subtitles always pass contrast over white tabletops
  const scrimGrad = ctx.createLinearGradient(0, height * 0.7, 0, height);
  scrimGrad.addColorStop(0, 'rgba(18, 15, 12, 0)');
  scrimGrad.addColorStop(1, 'rgba(18, 15, 12, 0.56)');
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(0, height * 0.7, width, height * 0.3);

  // Subtle cut indicator badge only when previewing WITHOUT skipping cuts inside a cut segment
  if (!skipCuts && !phase.segment.keep) {
    ctx.save();
    ctx.fillStyle = 'rgba(201, 74, 56, 0.88)';
    drawRoundedRectPath(ctx, width / 2 - 140 * u, height * 0.45, 280 * u, 48 * u, 8 * u);
    ctx.fill();
    ctx.fillStyle = '#FFF9F2';
    ctx.font = `700 ${Math.round(22 * u)}px "${project.fontConfig.bodyFont}", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ช่วงที่จะถูกตัดออก', width / 2, height * 0.45 + 24 * u);
    ctx.restore();
  }

  // 1. Sticky Projection Tag (Top-Left)
  if (project.motionStyle.showProjectionTag) {
    drawStickyProjectionTag(ctx, width, height, phase.localTime, project, pal);
  }

  // 2. Active Overlays
  const activeOverlays = getActiveOverlaysAtSourceTime(project.overlays, sourceTime);
  const activePolaroid = activeOverlays.find((o) => o.kind === 'referenceImage');
  const activeTechSpec = activeOverlays.find((o) => o.kind === 'techSpec');
  const activeStamp = activeOverlays.find((o) => o.kind === 'keyPoint' || o.kind === 'caution');

  if (activePolaroid) {
    drawReferencePolaroid(ctx, width, height, sourceTime, activePolaroid, project, assetImageMap, pal);
  }
  if (activeTechSpec) {
    drawTechSpecCard(
      ctx,
      width,
      height,
      sourceTime,
      activeTechSpec,
      project,
      Boolean(activePolaroid),
      pal
    );
  }
  if (activeStamp) {
    const hasBottomRibbon = height > width && Boolean(activePolaroid) && Boolean(activeTechSpec);
    drawKeyPointStamp(ctx, width, height, sourceTime, activeStamp, project, hasBottomRibbon, pal);
  }

  // 3. Editorial Subtitles
  const activeSub = getActiveSubtitleAtSourceTime(project.subtitles, sourceTime);
  if (activeSub) {
    drawEditorialSubtitles(ctx, width, height, sourceTime, activeSub, project, pal);
  }
}

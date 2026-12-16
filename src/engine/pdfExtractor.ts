import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { RadTechSpecs, StudyAsset } from '../types/project';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export async function extractAssetsFromPdf(
  file: File,
  onProgress?: (current: number, total: number) => void,
  maxPages = 80
): Promise<StudyAsset[]> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const pageCount = Math.min(pdf.numPages, maxPages);
  const renderScale = pageCount > 25 ? 1.1 : 1.45;
  const assets: StudyAsset[] = [];

  for (let i = 1; i <= pageCount; i++) {
    onProgress?.(i, pageCount);
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: renderScale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const textContent = await page.getTextContent();
    const textItems = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    assets.push({
      id: `pdf-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${file.name} (หน้า ${i})`,
      kind: 'pdf-page',
      pageNumber: i,
      dataUrl: canvas.toDataURL('image/jpeg', 0.88),
      width: canvas.width,
      height: canvas.height,
      extractedText: textItems,
    });
  }

  return assets;
}

export function loadImageFileAsAsset(file: File): Promise<StudyAsset> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`อ่านไฟล์รูปภาพ ${file.name} ไม่สำเร็จ`));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error(`ข้อมูลรูปภาพ ${file.name} ว่างเปล่า`));
        return;
      }
      const img = new Image();
      img.onload = () => {
        // Resize overly large camera images to keep canvas & browser memory fast on iPad
        const maxSide = 1400;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w > maxSide || h > maxSide) {
          const ratio = Math.min(maxSide / w, maxSide / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            resolve({
              id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              kind: 'image',
              dataUrl: canvas.toDataURL('image/jpeg', 0.9),
              width: w,
              height: h,
            });
            return;
          }
        }
        resolve({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          kind: 'image',
          dataUrl,
          width: w,
          height: h,
        });
      };
      img.onerror = () => reject(new Error(`ไม่สามารถถอดรหัสภาพ ${file.name} ได้`));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function parseRadTechSpecsFromText(text: string, fallback: RadTechSpecs): Partial<RadTechSpecs> {
  if (!text.trim()) return {};
  const result: Partial<RadTechSpecs> = {};

  const kvpMatch = text.match(/(\d{2,3}(?:\s*[-–]\s*\d{2,3})?)\s*kVp/i);
  if (kvpMatch) result.kvp = `${kvpMatch[1].replace(/\s+/g, '')} kVp`;

  const masMatch = text.match(/(\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?)\s*mAs/i);
  if (masMatch) result.mas = `${masMatch[1].replace(/\s+/g, '')} mAs`;

  const sidMatch = text.match(/(?:SID|FFD)\s*[:=]?\s*(\d{2,3}\s*(?:cm|in|นิ้ว)?)/i);
  if (sidMatch) {
    const raw = sidMatch[1].trim();
    result.sid = /cm|in|นิ้ว/i.test(raw) ? raw : `${raw} cm`;
  }

  const irMatch = text.match(/(?:IR|Film|Cassette)\s*[:=]?\s*(\d{1,2}\s*[x×]\s*\d{1,2}\s*(?:cm|in|นิ้ว|")?)/i);
  if (irMatch) result.irSize = irMatch[1].trim();

  const crMatch = text.match(/(?:CR|Central Ray)\s*(?:ให้จุดกึ่งกลางแสงลงที่|[:=-])?\s*([^\n.;]{4,64})/i);
  if (crMatch) result.cr = crMatch[1].trim();

  if (/ไม่ใช้\s*Grid|non[-\s]?grid|tabletop/i.test(text)) {
    result.grid = 'ไม่ใช้ Grid (Non-Grid)';
  } else if (/ใช้\s*Grid|\bgrid\b|bucky/i.test(text)) {
    result.grid = 'Grid / Bucky';
  }

  const projMatch = text.match(
    /\b(Hand|Finger|Thumb|Wrist|Forearm|Elbow|Humerus|Shoulder|Clavicle|Scapula|Chest|Abdomen|KUB|Pelvis|Hip|Femur|Knee|Tibia|Ankle|Foot|C-Spine|T-Spine|L-Spine|Skull|Sinus)\s+(PA|AP|Lateral|Oblique|Axial|Y-View|Scaphoid|Waters|Caldwell)\b/i
  );
  if (projMatch) {
    result.projectionName = `${projMatch[1].toUpperCase()} ${projMatch[2].toUpperCase()}`;
  } else if (!fallback.projectionName) {
    result.projectionName = 'RADTECH POSITIONING';
  }

  return result;
}

import type { ImageCheck, ImageSignals, SymptomId } from '../types';

export const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const MAX_BYTES = 10 * 1024 * 1024;
const MIN_SIDE = 200;

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
    img.src = url;
  });
}

/** Checks the real file bytes, not only the extension. */
async function sniffImage(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  const webp = head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 && head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50;
  return jpg || png || webp;
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max === 0 ? 0 : d / max, max];
}

// pixel classes
const C_OTHER = 0, C_GREEN = 1, C_YELLOW = 2, C_BROWN = 3, C_ORANGE = 4, C_WHITE = 5, C_DARK = 6;

export function analyzePixels(data: Uint8ClampedArray, w: number, h: number, origW: number, origH: number): ImageSignals {
  const n = w * h;
  const cls = new Uint8Array(n);
  const gray = new Float32Array(n);
  let lumSum = 0;
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = lum;
    lumSum += lum;
    const [hh, s, v] = rgbToHsv(r, g, b);
    let c = C_OTHER;
    if (v < 0.16) c = C_DARK;
    else if (s < 0.14 && v > 0.78) c = C_WHITE;
    else if (hh >= 70 && hh <= 170 && s > 0.18) c = C_GREEN;
    else if (hh >= 15 && hh < 42 && s > 0.55 && v > 0.55) c = C_ORANGE;
    else if (hh >= 42 && hh < 70 && s > 0.3 && v > 0.35) c = C_YELLOW;
    else if (hh >= 8 && hh < 42 && s > 0.22 && v <= 0.7) c = C_BROWN;
    cls[i] = c;
    counts[c]++;
  }

  // Laplacian variance (sharpness)
  let lapSum = 0, lapSq = 0, lapN = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = gray[i - w] + gray[i + w] + gray[i - 1] + gray[i + 1] - 4 * gray[i];
      lapSum += lap; lapSq += lap * lap; lapN++;
    }
  }
  const lapMean = lapSum / Math.max(1, lapN);
  const sharpness = lapSq / Math.max(1, lapN) - lapMean * lapMean;

  // White / dark pixels only count as symptoms when they sit next to leaf tissue
  const nearLeaf = (i: number) => {
    const x = i % w, y = (i / w) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const c = cls[yy * w + xx];
      if (c === C_GREEN || c === C_YELLOW) return true;
    }
    return false;
  };
  let whiteOnLeaf = 0, darkOnLeaf = 0;
  for (let i = 0; i < n; i++) {
    if (cls[i] === C_WHITE && nearLeaf(i)) whiteOnLeaf++;
    else if (cls[i] === C_DARK && nearLeaf(i)) darkOnLeaf++;
  }

  // Count lesion blobs (brown / dark / orange) touching leaf tissue
  const seen = new Uint8Array(n);
  let spotCount = 0;
  const maxBlob = n * 0.02;
  const stack: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = cls[i];
    if (seen[i] || !(c === C_BROWN || c === C_ORANGE || c === C_DARK)) continue;
    let size = 0, touches = false;
    stack.push(i); seen[i] = 1;
    while (stack.length) {
      const j = stack.pop()!;
      size++;
      const x = j % w, y = (j / w) | 0;
      const nb = [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y > 0 ? j - w : -1, y < h - 1 ? j + w : -1];
      for (const k of nb) {
        if (k < 0) continue;
        const ck = cls[k];
        if (ck === C_GREEN || ck === C_YELLOW) touches = true;
        if (!seen[k] && (ck === C_BROWN || ck === C_ORANGE || ck === C_DARK)) { seen[k] = 1; stack.push(k); }
      }
    }
    if (touches && size >= 3 && size <= maxBlob) spotCount++;
  }

  const plant = counts[C_GREEN] + counts[C_YELLOW] + counts[C_BROWN] + counts[C_ORANGE] + whiteOnLeaf + darkOnLeaf;
  const diseased = counts[C_YELLOW] + counts[C_BROWN] + counts[C_ORANGE] + whiteOnLeaf + darkOnLeaf;
  return {
    width: origW,
    height: origH,
    brightness: lumSum / n,
    sharpness,
    greenFrac: counts[C_GREEN] / n,
    yellowFrac: counts[C_YELLOW] / n,
    brownFrac: counts[C_BROWN] / n,
    whiteFrac: whiteOnLeaf / n,
    orangeFrac: counts[C_ORANGE] / n,
    darkSpotFrac: darkOnLeaf / n,
    plantFrac: plant / n,
    affectedFrac: plant > 0 ? diseased / plant : 0,
    spotCount,
  };
}

/** Thresholds are deliberately conservative. Values tuned for a 320px analysis image. */
export function evaluateSignals(s: ImageSignals, plantPartConfirmed: boolean): Omit<ImageCheck, 'signals'> {
  const blocking: string[] = [];
  const warnings: string[] = [];
  if (s.width < MIN_SIDE || s.height < MIN_SIDE) blocking.push('tooSmall');
  if (s.brightness < 38) blocking.push('tooDark');
  else if (s.brightness < 70) warnings.push('dim');
  if (s.brightness > 242) blocking.push('tooBright');
  if (s.sharpness < 8) blocking.push('tooBlurry');
  else if (s.sharpness < 30) warnings.push('blurry');
  const looksLikePlant = s.greenFrac >= 0.03 && s.plantFrac >= 0.1;
  if (!looksLikePlant && !plantPartConfirmed) blocking.push('noPlant');
  else if (s.plantFrac < 0.25) warnings.push('plantSmall');

  const suggested: SymptomId[] = [];
  const p = Math.max(s.plantFrac, 0.0001);
  if (s.yellowFrac / p > 0.2) suggested.push('yellowLeaves');
  if (s.brownFrac / p > 0.06 && s.spotCount >= 3) suggested.push('brownSpots');
  if (s.whiteFrac > 0.04) suggested.push('whitePowder');
  if (s.orangeFrac / p > 0.03 && s.spotCount >= 3) suggested.push('rustPustules');
  return { ok: blocking.length === 0, blocking, warnings, suggested };
}

export interface PreparedImage {
  check: ImageCheck;
  previewUrl: string;
  thumb: string; // ~160px jpeg data url for history
  aiData: string; // base64 jpeg (no prefix), max 1024px, for optional AI second opinion
}

export async function prepareImage(file: File, plantPartConfirmed = false): Promise<PreparedImage> {
  const fail = (key: string): PreparedImage => ({
    check: { ok: false, blocking: [key], warnings: [], signals: null, suggested: [] },
    previewUrl: '', thumb: '', aiData: '',
  });
  if (!file || file.size === 0) return fail('empty');
  if (!ACCEPTED_TYPES.includes(file.type.toLowerCase())) return fail('badType');
  if (file.size > MAX_BYTES) return fail('tooLarge');
  if (!(await sniffImage(file))) return fail('notImage');
  let img: HTMLImageElement;
  try {
    img = await loadImage(file);
  } catch {
    return fail('notImage');
  }
  const ow = img.naturalWidth, oh = img.naturalHeight;
  const draw = (max: number) => {
    const scale = Math.min(1, max / Math.max(ow, oh));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(ow * scale));
    c.height = Math.max(1, Math.round(oh * scale));
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return { c, ctx };
  };
  const a = draw(320);
  const px = a.ctx.getImageData(0, 0, a.c.width, a.c.height);
  const signals = analyzePixels(px.data, a.c.width, a.c.height, ow, oh);
  const ev = evaluateSignals(signals, plantPartConfirmed);
  const t = draw(160);
  const big = draw(1024);
  return {
    check: { ...ev, signals },
    previewUrl: URL.createObjectURL(file),
    thumb: t.c.toDataURL('image/jpeg', 0.7),
    aiData: big.c.toDataURL('image/jpeg', 0.85).split(',')[1] || '',
  };
}

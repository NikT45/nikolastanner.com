/* A soft, hand-drawn edge for CSS mask-image: a rounded rectangle whose
   outline wanders a little in and out (a few low sine waves for the
   overall wobble, a couple of faster ones so no stretch reads as ruled
   straight), filled white and feathered so it fades out instead of ending.

   Rasterized once onto a small offscreen canvas (a heavily blurred mask
   has no high-frequency detail, so ~220px is visually identical to full
   Retina resolution at ~1/40th the pixel count) and cached as a PNG data
   URI. This avoids per-click / per-composite SVG <feGaussianBlur> filter
   evaluation while keeping the exact same seeded hand-drawn silhouette. */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* The minimum inset for a given wobble and blur, in px. */
export const featherInset = (wobble: number, blur: number) => Math.ceil(wobble + blur * 3 + 2);

/* Three-pass box blur radii approximating a Gaussian with standard deviation
   `sigma` (Ivan Kutskir / W3C feGaussianBlur equivalence). */
function gaussBoxRadii(sigma: number): [number, number, number] {
  if (sigma < 0.5) return [0, 0, 0];
  const n = 3;
  const wIdeal = Math.sqrt((12 * sigma * sigma) / n + 1);
  let wl = Math.floor(wIdeal);
  if (wl % 2 === 0) wl--;
  const wu = wl + 2;
  const m = Math.round((n * (wl * wl + 4 * wl + 3) - 12 * sigma * sigma) / (4 * wl + 4));
  const r = (i: number) => Math.max(0, ((i < m ? wl : wu) - 1) >> 1);
  return [r(0), r(1), r(2)];
}

function boxBlurH(src: Float32Array, dst: Float32Array, w: number, h: number, r: number) {
  if (r <= 0) {
    dst.set(src);
    return;
  }
  const inv = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let acc = 0;
    for (let x = 0; x <= r; x++) {
      if (x < w) acc += src[row + x];
    }
    for (let x = 0; x < w; x++) {
      dst[row + x] = acc * inv;
      const addIdx = x + r + 1;
      const subIdx = x - r;
      if (addIdx < w) acc += src[row + addIdx];
      if (subIdx >= 0) acc -= src[row + subIdx];
    }
  }
}

function boxBlurV(src: Float32Array, dst: Float32Array, w: number, h: number, r: number) {
  if (r <= 0) {
    dst.set(src);
    return;
  }
  const inv = 1 / (2 * r + 1);
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = 0; y <= r; y++) {
      if (y < h) acc += src[y * w + x];
    }
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = acc * inv;
      const addY = y + r + 1;
      const subY = y - r;
      if (addY < h) acc += src[addY * w + x];
      if (subY >= 0) acc -= src[subY * w + x];
    }
  }
}

const maskCache = new Map<string, string>();
const MAX_CACHE = 32;

export function wobblyMask({
  seed,
  width,
  height,
  /* how far the outline wanders in and out, px */
  wobble,
  /* feather: the Gaussian's standard deviation, px */
  blur,
  /* extra inset beyond the minimum, px */
  extra = 0,
  /* squareness of the base shape: 2 is an ellipse, higher is boxier */
  squareness = 5,
}: {
  seed: number;
  width: number;
  height: number;
  wobble: number;
  blur: number;
  extra?: number;
  squareness?: number;
}) {
  const key = `${seed}|${Math.round(width)}|${Math.round(height)}|${wobble.toFixed(1)}|${blur.toFixed(1)}|${extra}|${squareness}`;
  const cached = maskCache.get(key);
  if (cached) return cached;

  const r = rng(seed);
  const waves = [2, 3, 5, 7, 11, 17].map((k, i) => ({
    k,
    phase: r() * Math.PI * 2,
    amp: (r() * 0.5 + 0.75) / (i + 1.6),
  }));
  const norm = waves.reduce((s, w) => s + w.amp, 0);
  const inset = featherInset(wobble, blur) + extra;
  const hw = width / 2 - inset;
  const hh = height / 2 - inset;
  const N = 72;
  const e = 2 / squareness;
  const pts: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2;
    const c = Math.cos(th);
    const s = Math.sin(th);
    const x = Math.sign(c) * Math.abs(c) ** e;
    const y = Math.sign(s) * Math.abs(s) ** e;
    /* noise in -1..1, applied outward along the shape */
    const n = waves.reduce((acc, w) => acc + w.amp * Math.sin(w.k * th + w.phase), 0) / norm;
    pts.push([width / 2 + (hw + wobble * n) * x, height / 2 + (hh + wobble * n) * y]);
  }

  /* Scale down so the longest side is at most 220px (<= 0.5x CSS px). */
  const scale = Math.min(0.5, 220 / Math.max(width, height, 1));
  const cw = Math.max(8, Math.round(width * scale));
  const ch = Math.max(8, Math.round(height * scale));
  const sx = cw / width;
  const sy = ch / height;

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "none";

  /* Closed Catmull-Rom through the points, as cubic Béziers */
  const p = (i: number) => pts[(i + N) % N];
  ctx.beginPath();
  ctx.moveTo(p(0)[0] * sx, p(0)[1] * sy);
  for (let i = 0; i < N; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    ctx.bezierCurveTo(
      (p1[0] + (p2[0] - p0[0]) / 6) * sx,
      (p1[1] + (p2[1] - p0[1]) / 6) * sy,
      (p2[0] - (p3[0] - p1[0]) / 6) * sx,
      (p2[1] - (p3[1] - p1[1]) / 6) * sy,
      p2[0] * sx,
      p2[1] * sy,
    );
  }
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.fill();

  /* Feather the alpha channel with a 3-pass separable box blur */
  const img = ctx.getImageData(0, 0, cw, ch);
  const data = img.data;
  const count = cw * ch;
  const a = new Float32Array(count);
  const b = new Float32Array(count);
  for (let i = 0; i < count; i++) a[i] = data[i * 4 + 3];

  const radii = gaussBoxRadii(blur * scale);
  for (const rad of radii) {
    boxBlurH(a, b, cw, ch, rad);
    boxBlurV(b, a, cw, ch, rad);
  }

  for (let i = 0; i < count; i++) {
    const o = i * 4;
    data[o] = 255;
    data[o + 1] = 255;
    data[o + 2] = 255;
    data[o + 3] = Math.round(a[i]);
  }
  ctx.putImageData(img, 0, 0);

  const result = `url("${canvas.toDataURL("image/png")}")`;
  if (maskCache.size >= MAX_CACHE) {
    const first = maskCache.keys().next().value;
    if (first !== undefined) maskCache.delete(first);
  }
  maskCache.set(key, result);
  return result;
}

/* Apply a mask to an element (both spellings, for older Safari). */
export function applyMask(el: HTMLElement, mask: string) {
  const s = el.style;
  for (const [k, v] of [
    ["mask-image", mask],
    ["mask-size", "100% 100%"],
    ["mask-repeat", "no-repeat"],
  ]) {
    s.setProperty(k, v);
    s.setProperty(`-webkit-${k}`, v);
  }
}

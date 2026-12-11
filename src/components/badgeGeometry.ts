/* Geometry shared by the badge's click-through views: where the badge
   sits in the monitor photo, where the paper sits in the scan, and
   quad helpers for mapping a flat element onto a projected quad. */

/* A quad in viewport pixels: tl, tr, br, bl. */
export type Quad = [number, number][];

/* Where the badge sits in badge-stuck.webp, as fractions of the photo, split
   at the crease. The lower half bends toward the camera, so the two halves
   are different planes. Clicked by hand on the photo. */
export const PHOTO_TOP: Quad = [
  [0.0578, 0.3144],
  [0.5056, 0.3178],
  [0.5378, 0.5233],
  [0.1156, 0.5156],
];
export const PHOTO_BOTTOM: Quad = [
  [0.1156, 0.5156],
  [0.5378, 0.5233],
  [0.6111, 0.6589],
  [0.2233, 0.6389],
];
/* The scan has transparent padding; this is where the paper actually is,
   as fractions of the image, plus the crease row. Measured from alpha. */
export const PAPER = { l: 0.0469, r: 0.9561, t: 0.0562, b: 0.9591 };
export const CREASE = 0.484;
export const BADGE_ASPECT = 1226 / 1283;

/* Homography that maps `from` (a quad in the element's own px) onto `to`
   (a quad in viewport px), as a CSS matrix3d. */
export function matrix3d(from: Quad, to: Quad) {
  // adjugate method (Heckbert)
  // Heckbert square-to-quad, as a row-major 3x3 acting on column vectors:
  // [x', y', w'] = H · [u, v, 1]
  const sq = (p: number[][]) => {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
    const px = x0 - x1 + x2 - x3,
      py = y0 - y1 + y2 - y3;
    if (px === 0 && py === 0)
      return [x1 - x0, x3 - x0, x0, y1 - y0, y3 - y0, y0, 0, 0, 1];
    const dx1 = x1 - x2,
      dx2 = x3 - x2,
      dy1 = y1 - y2,
      dy2 = y3 - y2;
    const det = dx1 * dy2 - dx2 * dy1;
    const g = (px * dy2 - dx2 * py) / det,
      h = (dx1 * py - px * dy1) / det;
    return [
      x1 - x0 + g * x1,
      x3 - x0 + h * x3,
      x0,
      y1 - y0 + g * y1,
      y3 - y0 + h * y3,
      y0,
      g,
      h,
      1,
    ];
  };
  const adj = (m: number[]) => [
    m[4] * m[8] - m[5] * m[7],
    m[2] * m[7] - m[1] * m[8],
    m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8],
    m[0] * m[8] - m[2] * m[6],
    m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6],
    m[1] * m[6] - m[0] * m[7],
    m[0] * m[4] - m[1] * m[3],
  ];
  const mul = (a: number[], b: number[]) => {
    const r = new Array(9).fill(0);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++) r[i * 3 + j] += a[i * 3 + k] * b[k * 3 + j];
    return r;
  };
  const src = sq(from);
  const dst = sq(to);
  const raw = mul(dst, adj(src));
  /* Normalize so m[3][3] === 1: identical projective transform, and keeps
     WAAPI / CSS matrix3d decomposition well-conditioned across keyframes. */
  const w = Math.abs(raw[8]) > 1e-9 ? raw[8] : 1;
  const H = raw.map((v) => v / w);
  // 3x3 homography → 4x4 column-major matrix3d, z row/col identity
  return `matrix3d(${H[0]},${H[3]},0,${H[6]},${H[1]},${H[4]},0,${H[7]},0,0,1,0,${H[2]},${H[5]},0,${H[8]})`;
}

/* the paper's quad inside a full-element quad, by bilinear interpolation */
export function paperQuad(q: Quad): Quad {
  const [tl, tr, br, bl] = q;
  const at = (u: number, v: number): [number, number] => {
    const top = [tl[0] + (tr[0] - tl[0]) * u, tl[1] + (tr[1] - tl[1]) * u];
    const bot = [bl[0] + (br[0] - bl[0]) * u, bl[1] + (br[1] - bl[1]) * u];
    return [top[0] + (bot[0] - top[0]) * v, top[1] + (bot[1] - top[1]) * v];
  };
  return [
    at(PAPER.l, PAPER.t),
    at(PAPER.r, PAPER.t),
    at(PAPER.r, PAPER.b),
    at(PAPER.l, PAPER.b),
  ];
}

export const lerpQ = (a: Quad, b: Quad, t: number): Quad =>
  a.map(([x, y], i) => [x + (b[i][0] - x) * t, y + (b[i][1] - y) * t]) as Quad;
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
/* split a quad along a horizontal fraction into top and bottom quads */
export function splitQuad(q: Quad, f: number): [Quad, Quad] {
  const [tl, tr, br, bl] = q;
  const ml: [number, number] = [
    tl[0] + (bl[0] - tl[0]) * f,
    tl[1] + (bl[1] - tl[1]) * f,
  ];
  const mr: [number, number] = [
    tr[0] + (br[0] - tr[0]) * f,
    tr[1] + (br[1] - tr[1]) * f,
  ];
  return [
    [tl, tr, mr, ml],
    [ml, mr, br, bl],
  ];
}

/* The copy icon turns into a tick by morphing, not by swapping icons.

   The back sheet's line runs like a snake round a track, counter-
   clockwise. Its hidden end, the one tucked behind the front sheet, leads:
   it slides out along the bottom and up the right side, and the rest of
   the line follows the path it took. Meanwhile the track shrinks from the
   back sheet's square to a small circle, so the line curls into a "C";
   carrying on round the circle turns the "C" into a "u", and the "u" bends
   tight into the check mark. The front sheet rounds into the big circle
   as the "C" forms. Then, after a pause, it all runs back.

   Keyframes shaped by hand in a scratch editor; one number drives it, 0
   the copy icon to 1 the tick, eased once from end to end. */

type Pt = [number, number];
const DEG = Math.PI / 180;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const n2 = (v: number) => v.toFixed(2);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/* 0 before a, 1 after b, an S between them */
const smooth = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};

export const LAST = 1;
/* ---- smooth keyed values ---- */

/* Monotone cubic through (t, value) keys (Fritsch-Carlson): smooth, and
   never overshooting a key, so nothing runs backwards between them. */
function monotone(ts: number[], vs: number[]) {
  const n = ts.length;
  const d = ts.slice(1).map((t, i) => (vs[i + 1] - vs[i]) / (t - ts[i]));
  const m = ts.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    if (d[i - 1] * d[i] <= 0) return 0;
    return 2 / (1 / d[i - 1] + 1 / d[i]);
  });
  return (t: number) => {
    if (t <= ts[0]) return vs[0];
    if (t >= ts[n - 1]) return vs[n - 1];
    let i = 0;
    while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i];
    const u = (t - ts[i]) / h;
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
    const h10 = u ** 3 - 2 * u ** 2 + u;
    const h01 = -2 * u ** 3 + 3 * u ** 2;
    const h11 = u ** 3 - u ** 2;
    return h00 * vs[i] + h10 * h * m[i] + h01 * vs[i + 1] + h11 * h * m[i + 1];
  };
}

/* The keyframes, from the editor: the copy icon, three moments while the
   line runs round, the "C", the "u" and the tick. */
const T = [0, 0.073, 0.211, 0.38, 0.547, 0.7, 1];
const key = (vs: number[]) => monotone(T, vs);

/* ---- the track ---- */

/* The track blends the back sheet's square (x and y 3 to 15, 1-unit
   corners) with an oval. The oval starts as big as the square, stays big
   and tall while the line runs round it, then shrinks fast into the small
   circle of the "C" and a little smaller and lower for the "u". */
const square = key([1, 0.88, 0.35, 0, 0, 0, 0]);
const ovalX = key([9, 9, 9.1, 9.07, 11.6, 12, 12]);
const ovalY = key([9, 9.2, 9.7, 9.54, 11.6, 11.8, 11.8]);
const ovalW = key([6, 5.8, 4.7, 4.85, 3.9, 3.1, 3.1]);
const ovalH = key([6, 6.1, 5.8, 5.8, 3.9, 3.1, 3.1]);

/* How far the square's edge is from its centre in a given direction. */
function squareEdge(dx: number, dy: number) {
  const half = 6;
  const r = 1;
  let lo = 0;
  let hi = half * 1.5;
  for (let i = 0; i < 26; i++) {
    const m = (lo + hi) / 2;
    const qx = Math.max(Math.abs(dx * m) - (half - r), 0);
    const qy = Math.max(Math.abs(dy * m) - (half - r), 0);
    if (Math.hypot(qx, qy) > r) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}

/* A point on the track at angle a (degrees; y points down, so going
   counter-clockwise means the angle falls). */
function track(a: number, t: number): Pt {
  const dx = Math.cos(a * DEG);
  const dy = Math.sin(a * DEG);
  const e = squareEdge(dx, dy);
  const sq = square(t);
  return [
    mix(ovalX(t) + ovalW(t) * dx, 9 + e * dx, sq),
    mix(ovalY(t) + ovalH(t) * dy, 9 + e * dy, sq),
  ];
}

/* ---- where the two ends are ---- */

/* The leading end (the copy sheet's hidden end, bottom left) shoots out
   along the bottom, slows as it wraps up the right side, then speeds up
   again for the spin from "C" to "u". The trailing end holds near the top
   right until the "C", then sweeps round after it. */
const head = key([-236.3, -269, -295.6, -319, -350.3, -410.5, -425]);
const tail = key([-33.7, -33.3, -48, -50, -52, -129.5, -140]);

/* The front sheet's progress from rounded square to circle. */
const roundness = key([0, 0.258, 0.474, 0.738, 1, 1, 1]);

/* ---- the tick ---- */

const N = 97;
/* n points spaced evenly along a line through the given points */
function resample(line: Pt[], n: number): Pt[] {
  const at = [0];
  for (let i = 1; i < line.length; i++)
    at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = at[at.length - 1];
  const out: Pt[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const d = (total * k) / (n - 1);
    while (j < line.length - 1 && at[j] < d) j++;
    const u = (d - at[j - 1]) / (at[j] - at[j - 1] || 1);
    out.push([mix(line[j - 1][0], line[j][0], u), mix(line[j - 1][1], line[j][1], u)]);
  }
  return out;
}
/* From its right tip (where the leading end lands) through the corner to
   its left tip, with one point exactly on the corner so it ends sharp. */
const TICK: Pt[] = (() => {
  const right: Pt = [15.5, 9.5];
  const corner: Pt = [11, 14];
  const left: Pt = [8.5, 11.5];
  const long = Math.hypot(corner[0] - right[0], corner[1] - right[1]);
  const short = Math.hypot(left[0] - corner[0], left[1] - corner[1]);
  const kc = Math.round(((N - 1) * long) / (long + short));
  const line = (a: Pt, b: Pt, u: number): Pt => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
  return [
    ...Array.from({ length: kc }, (_, k) => line(right, corner, k / kc)),
    ...Array.from({ length: N - kc }, (_, k) => line(corner, left, k / (N - 1 - kc))),
  ];
})();

/* The back sheet's line at time t, leading end first. */
function backAt(t: number): Pt[] {
  const from = head(t);
  const to = tail(t);
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 1.5));
  const line = resample(
    Array.from({ length: steps + 1 }, (_, i) => track(mix(from, to, i / steps), t)),
    N,
  );
  /* bending into the tick, from just before the "u" */
  const w = smooth(0.62, 1, t);
  return w === 0 ? line : line.map((q, k) => [mix(q[0], TICK[k][0], w), mix(q[1], TICK[k][1], w)]);
}

/* The front sheet as x, y, width, height, corner radius: a rounded square,
   then a circle of radius 9 in the middle of the icon. */
const FRONT_FROM = [9, 9, 12, 12, 2];
const FRONT_TO = [3, 3, 18, 18, 9];

/* The timing: the full trip each way, the pause on the tick, and the
   easing (an ease-in-out cubic, its second handle pulled in a touch by
   eye): a shape changing in place, one sweep. */
export const COPY_MOTION = { inMs: 480, outMs: 360, hold: 1600 };

/* cubic-bezier(x1, y1, x2, y2) as a function of progress. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0 || x >= 1) return x;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}
export const ease = bezier(0.65, 0, 0.33, 1);

/* The icon at time t (0 to 1), written straight onto its two SVG elements
   (so a frame never goes through React). The front sheet rounds into its
   circle as the track does. */
export function drawMorph(back: SVGPathElement | null, front: SVGRectElement | null, t: number) {
  back?.setAttribute("d", "M" + backAt(t).map(([x, y]) => `${n2(x)} ${n2(y)}`).join("L"));
  const f = roundness(t);
  const [x, y, w, h, r] = FRONT_FROM.map((v, k) => mix(v, FRONT_TO[k], f));
  if (front) {
    front.setAttribute("x", n2(x));
    front.setAttribute("y", n2(y));
    front.setAttribute("width", n2(w));
    front.setAttribute("height", n2(h));
    front.setAttribute("rx", n2(r));
  }
}

/* The copy icon's resting shapes, for first paint and no-JS. */
export const RESTING = {
  front: { x: 9, y: 9, width: 12, height: 12, rx: 2 },
  back: "M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1",
};

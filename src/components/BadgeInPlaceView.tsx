"use client";

import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import TransitionLink from "./TransitionLink";
import {
  BADGE_ASPECT,
  CREASE,
  easeInOut,
  lerpQ,
  matrix3d,
  PAPER,
  paperQuad,
  PHOTO_BOTTOM,
  PHOTO_TOP,
  splitQuad,
  type Quad,
} from "./badgeGeometry";
import { applyMask, featherInset, wobblyMask } from "./wobblyMask";

/* Tap-to-reveal, in place. A flat copy of the badge peels off the 3D one
   and warps into the badge's place in the monitor photo, bent at the
   crease, landing on the empty monitor before the real photo comes up
   under it. The photo opens right where the badge hangs, and nothing
   dims: behind the photo, and separately behind its note card, is a soft
   blob in the page colour that covers whatever is underneath, so each
   melts into the page colour rather than into busy video. Photo, card and
   blobs all have the same wavering hand-drawn edge, rasterized once onto
   small offscreen canvases (wobblyMask.ts).

   All motion runs via Web Animations API (compositor-only transform and
   opacity, no per-frame JS or filter: blur), so the transition stays off
   the main thread even while the demo videos keep playing.
   Click anywhere or Escape runs it back. `start` is the badge's projected
   quad in viewport px. */

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const centroid = (q: Quad): [number, number] => [
  q.reduce((s, p) => s + p[0], 0) / q.length,
  q.reduce((s, p) => s + p[1], 0) / q.length,
];

/* the badge's centre inside the monitor photo, as fractions of it */
const IN_PHOTO = centroid([...PHOTO_TOP, ...PHOTO_BOTTOM]);

const PHOTO_SEED = 812;
const CARD_SEED = 2112;
const BLOB_SEED = 45;
const CARD_BLOB_SEED = 77;
const MARGIN = 16;

/* opening & closing timings, ms */
const TRAVEL_MS = 1000;
const LAND_MS = 520;
const CARD_LEAD = 300;
const BLOB_MS = 560;
const PHOTO_DELAY = 400;
const CLOSE_LAND_MS = 360;
const CLOSE_TRAVEL_MS = 900;
const CARD_BLOB_MS = Math.round(LAND_MS * 0.6);
const EASE_OUT = "cubic-bezier(0.215, 0.61, 0.355, 1)";
/* Dense precomputed homography keyframes (25ms apart) so the projective
   warp runs entirely on the compositor thread via WAAPI. */
const WARP_STEPS = 40;

const makeWarpFrames = (src: Quad, from: Quad, to: Quad): Keyframe[] =>
  Array.from({ length: WARP_STEPS + 1 }, (_, i) => {
    const u = i / WARP_STEPS;
    return {
      offset: u,
      transform: matrix3d(src, lerpQ(from, to, easeInOut(u))),
    };
  });

export default function BadgeInPlaceView({ start, onClose }: { start: Quad; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const blob = useRef<HTMLDivElement>(null);
  const cardBlob = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const blank = useRef<HTMLImageElement>(null);
  const real = useRef<HTMLImageElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const cardBody = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const topImg = useRef<HTMLImageElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const bottomImg = useRef<HTMLImageElement>(null);
  const closing = useRef(false);

  /* Mounted only after a client-side click on the 3D badge, so document.body
     is available immediately without a second render pass. */
  const host = typeof document !== "undefined" ? document.body : null;

  useLayoutEffect(() => {
    if (!host || !root.current) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = {
      root: root.current!,
      blob: blob.current!,
      cardBlob: cardBlob.current!,
      photo: photo.current!,
      blank: blank.current!,
      real: real.current!,
      card: card.current!,
      cardBody: cardBody.current!,
      top: top.current!,
      topImg: topImg.current!,
      bottom: bottom.current!,
      bottomImg: bottomImg.current!,
    };
    const place = (e: HTMLElement, x: number, y: number, w: number, h?: number) => {
      e.style.left = `${x}px`;
      e.style.top = `${y}px`;
      e.style.width = `${w}px`;
      if (h !== undefined) e.style.height = `${h}px`;
    };

    /* ---- read page geometry first ---- */
    const links = document.querySelector('nav[aria-label="contact"]')?.getBoundingClientRect();
    const floor = links && links.top < vh ? links.top - 8 : vh - MARGIN;
    const bio = document.querySelector("[data-badge-ceiling]")?.getBoundingClientRect();
    const ceiling = bio && bio.bottom > 0 ? bio.bottom + 8 : MARGIN;

    /* ---- layout: photo, card and a blob behind each ---- */
    const blobFeather = { wobble: 18, blur: 14 };
    /* how far the blob reaches past what it covers, and how much of that
       is visible at all (its outer band is fully transparent) */
    const M = featherInset(blobFeather.wobble, blobFeather.blur) + blobFeather.blur * 2;
    const blobSeen = M - blobFeather.blur * 3;

    const badgeCentre = centroid(paperQuad(start));
    let S = Math.min(vh * 0.64, vw * 0.4, 560);
    const photoFeather = (s: number) => ({ wobble: s * 0.03, blur: s * 0.02 });
    const inset = (s: number) => {
      const f = photoFeather(s);
      return featherInset(f.wobble, f.blur);
    };
    /* the photo's visible part has to fit between the ceiling and the
       floor, less the blob's visible fringe; shrink it if it can't */
    const room = floor - ceiling - 2 * blobSeen;
    while (S - 2 * inset(S) > room && S > 240) S -= 10;
    const pIn = inset(S);
    /* centred on the badge, then pulled back inside that space */
    const px = clamp(badgeCentre[0] - IN_PHOTO[0] * S, MARGIN - pIn, vw - S + pIn - MARGIN);
    const py = clamp(badgeCentre[1] - IN_PHOTO[1] * S, ceiling + blobSeen - pIn, floor - blobSeen - S + pIn);

    /* Measure the card's text ink once at width CW before placing all layers */
    const CW = 340;
    const GAP = 40;
    const OVERLAP = 88;
    const cardFeather = { wobble: 10, blur: 8 };
    const halfLine = blobFeather.blur * 2;
    const fringe = blobSeen - halfLine;
    place(el.card, 0, 0, CW);
    const CH = el.card.offsetHeight;
    const range = document.createRange();
    range.selectNodeContents(el.cardBody);
    const ink = range.getBoundingClientRect();
    const box = el.card.getBoundingClientRect();
    const photoEdge = px + S - pIn;
    const textX = Math.min(photoEdge - OVERLAP + GAP, vw - MARGIN - fringe - GAP - ink.width);
    const textY = clamp(
      py + S * 0.52 - ink.height / 2,
      ceiling + fringe + GAP,
      floor - fringe - GAP - ink.height,
    );
    const cx = textX - (ink.left - box.left);
    const cy = textY - (ink.top - box.top);

    /* ---- apply layout & cached canvas masks in one write pass ---- */
    place(el.photo, px, py, S, S);
    applyMask(el.photo, wobblyMask({ seed: PHOTO_SEED, width: S, height: S, ...photoFeather(S) }));

    place(el.card, cx, cy, CW);
    applyMask(el.card, wobblyMask({ seed: CARD_SEED, width: CW, height: CH, squareness: 4, ...cardFeather }));

    const blobOver = (e: HTMLElement, seed: number, x0: number, y0: number, x1: number, y1: number) => {
      const w = x1 - x0 + 2 * M;
      const h = y1 - y0 + 2 * M;
      place(e, x0 - M, y0 - M, w, h);
      applyMask(e, wobblyMask({ seed, width: w, height: h, squareness: 3.4, ...blobFeather }));
    };
    blobOver(el.blob, BLOB_SEED, px + pIn, py + pIn, px + S - pIn, py + S - pIn);
    blobOver(
      el.cardBlob,
      CARD_BLOB_SEED,
      textX - GAP + halfLine,
      textY - GAP + halfLine,
      textX + ink.width + GAP - halfLine,
      textY + ink.height + GAP - halfLine,
    );

    /* ---- the badge copy, split at the crease ---- */
    const inPhoto = (q: Quad): Quad => q.map(([x, y]) => [px + x * S, py + y * S]) as Quad;
    const photoTop = inPhoto(PHOTO_TOP);
    const photoBottom = inPhoto(PHOTO_BOTTOM);
    const [startTop, startBottom] = splitQuad(paperQuad(start), (CREASE - PAPER.t) / (PAPER.b - PAPER.t));
    const cw = 400;
    const ch = cw * BADGE_ASPECT;
    const hTop = ch * CREASE;
    place(el.top, 0, 0, cw, hTop);
    place(el.bottom, 0, 0, cw, ch - hTop);
    el.topImg.style.height = `${ch}px`;
    el.bottomImg.style.height = `${ch}px`;
    el.bottomImg.style.top = `${-hTop}px`;
    const srcTop: Quad = [
      [PAPER.l * cw, PAPER.t * ch],
      [PAPER.r * cw, PAPER.t * ch],
      [PAPER.r * cw, CREASE * ch],
      [PAPER.l * cw, CREASE * ch],
    ];
    const srcBot: Quad = [
      [PAPER.l * cw, 0],
      [PAPER.r * cw, 0],
      [PAPER.r * cw, (PAPER.b - CREASE) * ch],
      [PAPER.l * cw, (PAPER.b - CREASE) * ch],
    ];

    /* Place the 2D badge right over the hidden 3D badge before first paint */
    el.top.style.transform = matrix3d(srcTop, startTop);
    el.bottom.style.transform = matrix3d(srcBot, startBottom);
    el.root.style.opacity = "1";

    let stopped = false;
    let started = false;
    let openedAt = 0;
    let travelAnims: Animation[] = [];
    let landAnims: Animation[] = [];
    let activeAnims: Animation[] = [];

    const track = (...anims: Animation[]) => {
      activeAnims.push(...anims);
      return anims;
    };

    const run = async () => {
      if (reduced) {
        el.blob.style.opacity = "1";
        el.photo.style.opacity = "1";
        el.real.style.opacity = "1";
        el.cardBlob.style.opacity = "1";
        el.card.style.opacity = "1";
        el.top.style.opacity = "0";
        el.bottom.style.opacity = "0";
        return;
      }

      /* Start decoding the real photo off the main thread immediately, and
         wait briefly for the copy + empty monitor so the first frames draw. */
      el.real.decode().catch(() => {});
      await Promise.race([
        Promise.all([el.topImg.decode(), el.bottomImg.decode(), el.blank.decode()]).catch(() => {}),
        new Promise((r) => setTimeout(r, 150)),
      ]);
      if (stopped) return;

      const topFrames = makeWarpFrames(srcTop, startTop, photoTop);
      const botFrames = makeWarpFrames(srcBot, startBottom, photoBottom);

      const topWarp = el.top.animate(topFrames, {
        duration: TRAVEL_MS,
        easing: "linear",
        fill: "both",
      });
      const botWarp = el.bottom.animate(botFrames, {
        duration: TRAVEL_MS,
        easing: "linear",
        fill: "both",
      });
      const blobAnim = el.blob.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: BLOB_MS,
        easing: EASE_OUT,
        fill: "both",
      });
      const photoAnim = el.photo.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: PHOTO_DELAY,
        duration: TRAVEL_MS - PHOTO_DELAY,
        easing: EASE_OUT,
        fill: "both",
      });

      const realAnim = el.real.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: TRAVEL_MS,
        duration: LAND_MS,
        easing: "linear",
        fill: "both",
      });
      const topFade = el.top.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: TRAVEL_MS,
        duration: LAND_MS,
        easing: "linear",
        fill: "both",
      });
      const botFade = el.bottom.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: TRAVEL_MS,
        duration: LAND_MS,
        easing: "linear",
        fill: "both",
      });
      const cardBlobAnim = el.cardBlob.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: TRAVEL_MS - CARD_LEAD,
        duration: CARD_BLOB_MS,
        easing: EASE_OUT,
        fill: "both",
      });
      const cardAnim = el.card.animate(
        [
          { opacity: 0, transform: "translateX(16px)" },
          { opacity: 1, transform: "translateX(0px)" },
        ],
        {
          delay: TRAVEL_MS - CARD_LEAD,
          duration: LAND_MS,
          easing: EASE_OUT,
          fill: "both",
        },
      );

      travelAnims = [topWarp, botWarp, blobAnim, photoAnim];
      landAnims = [realAnim, topFade, botFade, cardBlobAnim, cardAnim];
      track(...travelAnims, ...landAnims);
      openedAt = performance.now();
      started = true;
    };
    run();

    const close = async () => {
      if (closing.current) return;
      closing.current = true;
      stopped = true;
      if (reduced) {
        const fade = el.root.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 200,
          fill: "forwards",
        });
        track(fade);
        await fade.finished.catch(() => {});
        onClose();
        return;
      }
      if (!started) {
        onClose();
        return;
      }

      const elapsed = performance.now() - openedAt;
      const landP = clamp01((elapsed - TRAVEL_MS) / LAND_MS);
      const cardStart = TRAVEL_MS - CARD_LEAD;
      const cardP = clamp01((elapsed - cardStart) / LAND_MS);
      const cardBlobP = clamp01((elapsed - cardStart) / CARD_BLOB_MS);
      const travelU = clamp01(elapsed / TRAVEL_MS);

      /* Cancel the forward landing/card animations before playing clean
         zero-delay close animations from their exact current progress. */
      landAnims.forEach((a) => a.cancel());

      const reverseCard = (duration: number): Animation[] => {
        if (cardP <= 0 && cardBlobP <= 0) return [];
        const c = easeOut(cardP);
        const cb = easeOut(cardBlobP);
        return track(
          el.card.animate(
            [
              { opacity: c, transform: `translateX(${((1 - c) * 16).toFixed(2)}px)` },
              { opacity: 0, transform: "translateX(16px)" },
            ],
            { duration, easing: EASE_OUT, fill: "forwards" },
          ),
          el.cardBlob.animate([{ opacity: cb }, { opacity: 0 }], {
            duration: Math.max(60, Math.round(duration * 0.75)),
            easing: EASE_OUT,
            fill: "forwards",
          }),
        );
      };

      let parallelClose: Animation[] = [];
      if (landP > 0) {
        /* Badge has started landing: un-land the photo and hide the card first */
        const dur = Math.max(80, Math.round(CLOSE_LAND_MS * Math.max(landP, cardP)));
        const phase1 = [
          ...track(
            el.real.animate([{ opacity: landP }, { opacity: 0 }], {
              duration: dur,
              easing: "linear",
              fill: "forwards",
            }),
            el.top.animate([{ opacity: 1 - landP }, { opacity: 1 }], {
              duration: dur,
              easing: "linear",
              fill: "forwards",
            }),
            el.bottom.animate([{ opacity: 1 - landP }, { opacity: 1 }], {
              duration: dur,
              easing: "linear",
              fill: "forwards",
            }),
          ),
          ...reverseCard(dur),
        ];
        await Promise.all(phase1.map((a) => a.finished.catch(() => {})));
      } else if (cardP > 0) {
        /* Interrupted late in travel: fold the peeking card back in parallel */
        parallelClose = reverseCard(Math.max(80, Math.round(CLOSE_LAND_MS * cardP)));
      }

      /* Play fresh forward WAAPI close animations from the exact current
         position rather than mutating playbackRate on finished animations
         (which can resolve .finished immediately in Chrome). */
      travelAnims.forEach((a) => a.cancel());
      const phase2: Animation[] = [...parallelClose];
      if (travelU > 0) {
        const closeDur = Math.max(80, Math.round(CLOSE_TRAVEL_MS * travelU));
        const curT = easeInOut(travelU);
        const curTop = lerpQ(startTop, photoTop, curT);
        const curBot = lerpQ(startBottom, photoBottom, curT);
        const curPhoto = easeOut(clamp01((elapsed - PHOTO_DELAY) / (TRAVEL_MS - PHOTO_DELAY)));
        const curBlob = easeOut(clamp01(elapsed / BLOB_MS));

        phase2.push(
          ...track(
            el.top.animate(makeWarpFrames(srcTop, curTop, startTop), {
              duration: closeDur,
              easing: "linear",
              fill: "both",
            }),
            el.bottom.animate(makeWarpFrames(srcBot, curBot, startBottom), {
              duration: closeDur,
              easing: "linear",
              fill: "both",
            }),
          ),
        );

        if (curPhoto > 0) {
          phase2.push(
            ...track(
              el.photo.animate([{ opacity: curPhoto }, { opacity: 0 }], {
                duration: Math.max(60, Math.round(closeDur * 0.6)),
                easing: EASE_OUT,
                fill: "both",
              }),
            ),
          );
        }

        if (curBlob > 0) {
          const scaledBlobDur = Math.max(60, Math.round(closeDur * (BLOB_MS / TRAVEL_MS)));
          const blobOutDelay = curPhoto > 0 ? Math.max(0, closeDur - scaledBlobDur) : 0;
          const blobOutDur = curPhoto > 0 ? scaledBlobDur : closeDur;
          phase2.push(
            ...track(
              el.blob.animate([{ opacity: curBlob }, { opacity: 0 }], {
                delay: blobOutDelay,
                duration: blobOutDur,
                easing: EASE_OUT,
                fill: "both",
              }),
            ),
          );
        }
      }
      if (phase2.length) {
        await Promise.all(phase2.map((a) => a.finished.catch(() => {})));
      }
      onClose();
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    el.root.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    return () => {
      stopped = true;
      activeAnims.forEach((a) => a.cancel());
      activeAnims = [];
      el.root.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [start, onClose, host]);

  if (!host) return null;
  const half = "absolute left-0 top-0 origin-top-left overflow-hidden will-change-transform";
  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-label="the badge on my monitor"
      className="vt-badge-overlay fixed inset-0 z-[60] opacity-0"
    >
      <div ref={blob} className="absolute bg-bg opacity-0" />
      <div ref={photo} className="absolute opacity-0">
        <img
          ref={blank}
          src="/badge-stuck-blank.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <img
          ref={real}
          src="/badge-stuck.webp"
          alt="the guest badge taped to the bottom bezel of my monitor"
          className="absolute inset-0 h-full w-full object-cover opacity-0"
        />
      </div>
      <div ref={cardBlob} className="absolute bg-bg opacity-0" />
      <div ref={card} className="absolute bg-bg p-14 opacity-0 will-change-transform">
        <div ref={cardBody}>
          <p className="text-[0.8125rem] text-text-dim">guest badge · 08/12</p>
          <p className="mt-2 text-[1.0625rem] leading-[1.5] tracking-[-0.011em] text-text">
            kept this badge stuck to my monitor for two years
          </p>
          <TransitionLink
            href="/story"
            direction="forward"
            onClick={(e) => e.stopPropagation()}
            className="mt-4 inline-block text-[0.875rem] text-accent no-underline transition-colors duration-200 hover:text-text"
          >
            read the story &rarr;
          </TransitionLink>
        </div>
      </div>
      <div ref={bottom} className={half}>
        <img
          ref={bottomImg}
          src="/guest-badge.webp"
          alt=""
          aria-hidden="true"
          className="absolute left-0 w-full brightness-[0.845] saturate-[0.95]"
        />
      </div>
      <div ref={top} className={half}>
        <img
          ref={topImg}
          src="/guest-badge.webp"
          alt=""
          aria-hidden="true"
          className="absolute left-0 top-0 w-full brightness-[0.845] saturate-[0.95]"
        />
      </div>
    </div>,
    host,
  );
}

"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";

/* Three.js only on the client, and only once the page shell has shipped. */
const HangingBadge = dynamic(() => import("./HangingBadge"), { ssr: false });

/* Exact 2D projection of the resting 3D badge inside the square canvas
   (camera z=8.6, fov=32 => frustum 4.932 units; BADGE_W=1.75,
   BADGE_H=1.67225, SLOT_FROM_TOP=0.13*BADGE_H, pin at canvas centre).
   Used to paint an instant SSR/first-paint placeholder while Three.js +
   WebGL boot, and to start fetching guest-badge.webp immediately without
   waiting on the Three.js chunk. */
const VIEW_UNITS = 2 * 8.6 * Math.tan((16 * Math.PI) / 180);
const BADGE_W_PCT = (1.75 / VIEW_UNITS) * 100;
const BADGE_H_PCT = ((1.75 * (1226 / 1283)) / VIEW_UNITS) * 100;
const PIN_PCT = (0.08 / VIEW_UNITS) * 100;

export default function HangingBadgeLoader({
  className,
  scale = 1,
  media = "(min-width: 1024px)",
}: {
  className?: string;
  scale?: number;
  media?: string;
}) {
  const [mount3d, setMount3d] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const handleReady = useCallback(() => setWebglReady(true), []);

  useEffect(() => {
    const mq = window.matchMedia(media);
    const sync = () => {
      if (mq.matches) setMount3d(true);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [media]);

  const wPct = BADGE_W_PCT * scale;
  const hPct = BADGE_H_PCT * scale;
  const topPct = 50 - 0.13 * hPct;
  const leftPct = 50 - wPct / 2;
  const pinPct = PIN_PCT * scale;

  return (
    <div className={className}>
      {!webglReady && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 select-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/guest-badge.webp"
            alt=""
            fetchPriority="high"
            style={{
              width: `${wPct.toFixed(3)}%`,
              height: `${hPct.toFixed(3)}%`,
              top: `${topPct.toFixed(3)}%`,
              left: `${leftPct.toFixed(3)}%`,
            }}
            className="absolute brightness-[0.845] saturate-[0.95] drop-shadow-[-2px_6px_8px_rgba(0,0,0,0.2)] dark:drop-shadow-[-2px_6px_10px_rgba(0,0,0,0.45)]"
          />
          <span
            style={{
              width: `${pinPct.toFixed(3)}%`,
              height: `${pinPct.toFixed(3)}%`,
            }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#a3b0ba,#546069)] shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
          />
        </div>
      )}
      {mount3d && (
        <HangingBadge
          className={`h-full w-full ${webglReady ? "opacity-100" : "opacity-0"}`}
          scale={scale}
          onReady={handleReady}
        />
      )}
    </div>
  );
}

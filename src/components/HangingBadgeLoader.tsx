"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

/* Three.js only on the client, and only once the page shell has shipped. */
const HangingBadge = dynamic(() => import("./HangingBadge"), { ssr: false });

/* The badge is ~170 KB of three.js and a WebGL context, so it is only
   fetched where it can be seen (`media`, the same breakpoint that shows
   its slot) and only once the browser is idle after load, so it never
   competes with the first paint or the demo videos starting. */
export default function HangingBadgeLoader({
  className,
  scale,
  media = "(min-width: 1024px)",
}: {
  className?: string;
  scale?: number;
  media?: string;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(media);
    let idle = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      if (!mq.matches || idle || timer) return;
      const go = () => setReady(true);
      if ("requestIdleCallback" in window) idle = requestIdleCallback(go, { timeout: 2500 });
      else timer = setTimeout(go, 1200);
    };
    /* after load if it hasn't happened yet; on a later resize into the
       breakpoint too */
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    mq.addEventListener("change", arm);
    return () => {
      window.removeEventListener("load", arm);
      mq.removeEventListener("change", arm);
      if (idle) cancelIdleCallback(idle);
      if (timer) clearTimeout(timer);
    };
  }, [media]);

  if (!ready) return null;
  return <HangingBadge className={className} scale={scale} />;
}

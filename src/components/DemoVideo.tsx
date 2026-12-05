"use client";

import { useEffect, useRef, useState } from "react";

/* Plays only while on screen and the tab is visible so looping videos don't
   compete for decode time. Stays on its poster when the visitor prefers
   reduced motion, with an opt-in play/pause control. */
export default function DemoVideo({
  project,
  play = true,
  className = "aspect-video w-full rounded-[8px]",
}: {
  project: { name: string; video: string; poster: string };
  play?: boolean;
  /* Box shape: aspect, width and corner radius. */
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [manualPlay, setManualPlay] = useState(false);

  useEffect(() => {
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(motionMq.matches);
    sync();
    motionMq.addEventListener("change", sync);

    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      motionMq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const shouldPlay = play && !tabHidden && (reducedMotion ? manualPlay : onScreen);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (shouldPlay) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [shouldPlay]);

  return (
    <div className={`demo-frame relative overflow-hidden bg-bg-subtle ${className}`}>
      <video
        ref={ref}
        src={project.video}
        poster={project.poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={`${project.name} demo`}
        className="h-full w-full object-cover"
      />
      {/* Hairline: a 1px edge inside the frame, over the picture, so a light
          demo keeps its shape on a light page. It inherits the frame's
          radius. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_var(--color-hairline)]"
      />
      {reducedMotion && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setManualPlay((p) => !p);
          }}
          aria-label={manualPlay ? `pause ${project.name} demo` : `play ${project.name} demo`}
          className="absolute right-2.5 bottom-2.5 z-10 inline-flex cursor-pointer items-center gap-1 rounded-full border border-rule bg-bg/85 px-2.5 py-1 text-[0.6875rem] font-medium tracking-[0.04em] text-text backdrop-blur-md transition-transform duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {manualPlay ? "pause" : "play"}
        </button>
      )}
    </div>
  );
}

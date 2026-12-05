"use client";

import { useEffect, useRef, useState } from "react";

/* Plays only while on screen so the looping videos don't compete for
   decode time, and stays on its poster when the visitor prefers reduced
   motion. `play` holds it paused even on screen: the stack uses it for
   every demo but the one on top, since the observer still counts a
   covered demo as visible. */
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

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (onScreen && play) video.play().catch(() => {});
    else video.pause();
  }, [onScreen, play]);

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
    </div>
  );
}

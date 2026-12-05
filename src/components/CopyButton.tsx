"use client";

import { useEffect, useRef, useState } from "react";
import { COPY_MOTION, drawMorph, ease, LAST, mix, RESTING } from "./copyMorph";

/* Copy to clipboard; the icon morphs from the copy sheets into a tick and
   back (copyMorph.ts has the shapes and the timing). */

export default function CopyButton({
  text,
  label = "copy",
  className = "text-text-dim hover:text-accent focus-visible:text-accent",
}: {
  text: string;
  label?: string;
  /* colour classes: default, hover and focus */
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const back = useRef<SVGPathElement>(null);
  const front = useRef<SVGRectElement>(null);
  const progress = useRef(0);
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const draw = (p: number) => {
    progress.current = p;
    drawMorph(back.current, front.current, p);
  };

  /* Tweens from wherever the icon is now, so a click mid-way picks up from
     there; a partial trip takes the matching part of the full time. */
  const play = (to: number, full: number) => {
    const id = ++run.current;
    const from = progress.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(to);
      return;
    }
    const ms = (full * Math.abs(to - from)) / LAST;
    if (ms < 1) return;
    const start = performance.now();
    const frame = (now: number) => {
      if (id !== run.current) return;
      const k = Math.min(1, (now - start) / ms);
      draw(mix(from, to, ease(k)));
      if (k < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  /* On unmount: stop any run in flight and the pending way back. */
  useEffect(() => {
    const runs = run;
    const pending = timer;
    return () => {
      runs.current++;
      if (pending.current) clearTimeout(pending.current);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    play(LAST, COPY_MOTION.inMs);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setCopied(false);
      /* back out the same way, a little quicker */
      play(0, COPY_MOTION.outMs);
    }, COPY_MOTION.hold);
  };

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "copied" : label}
        title={copied ? "copied" : label}
        className={`relative inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-[color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.92] after:absolute after:-inset-2 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* the copy icon as drawn before any click (and without JS); the
              first click's draw() takes over these attributes */}
          <rect ref={front} {...RESTING.front} />
          <path ref={back} d={RESTING.back} />
        </svg>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "email copied to clipboard" : ""}
      </span>
    </>
  );
}

"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/* Copy to clipboard. The two icons sit on top of each other and cross:
   the outgoing one shrinks, blurs and fades while the incoming one grows
   in from the same spot, then after a pause they cross back. CSS
   transitions, so a second click mid-swap just retargets from wherever
   they are. */

const HOLD_MS = 1600;

const icon =
  "absolute transition-[opacity,scale,filter] duration-200 ease-[var(--ease-out)] motion-reduce:transition-opacity motion-reduce:duration-100";
const shown = "opacity-100 scale-100 blur-[0px]";
const hidden = "opacity-0 scale-50 blur-[2px]";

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
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const pending = timer;
    return () => {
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
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), HOLD_MS);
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
        <Copy aria-hidden="true" size={14} strokeWidth={1.75} className={`${icon} ${copied ? hidden : shown}`} />
        <Check aria-hidden="true" size={14} strokeWidth={2} className={`${icon} ${copied ? shown : hidden}`} />
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "email copied to clipboard" : ""}
      </span>
    </>
  );
}

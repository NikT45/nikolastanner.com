"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Theme = "light" | "dark";

const read = (): Theme =>
  document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";

/* Light/dark switch. By default a small fixed button, top right; `inline`
   drops the positioning so a layout can place it (the sidebar puts it
   beside the name on desktop and hides the fixed one, see globals.css).
   The inline script in layout.tsx has already set data-theme before
   hydration; every copy reads that attribute, follows it with an observer
   and flips it on click, so two copies can never disagree. */
export default function ThemeToggle({
  inline = false,
  className = "",
}: {
  inline?: boolean;
  className?: string;
}) {
  const [theme, setTheme] = useState<Theme | null>(null);
  const switchTimer = useRef<number | null>(null);

  useEffect(() => {
    setTheme(read());
    const mo = new MutationObserver(() => setTheme(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      mo.disconnect();
      if (switchTimer.current !== null) window.clearTimeout(switchTimer.current);
    };
  }, []);

  const toggle = () => {
    const next: Theme = read() === "dark" ? "light" : "dark";
    const root = document.documentElement;
    /* see globals.css: suspends per-element colour fades for the switch */
    root.setAttribute("data-theme-switching", "");
    if (switchTimer.current !== null) {
      window.clearTimeout(switchTimer.current);
    }
    switchTimer.current = window.setTimeout(() => {
      root.removeAttribute("data-theme-switching");
      switchTimer.current = null;
    }, 340);
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "switch to light mode" : "switch to dark mode"}
      title={dark ? "light mode" : "dark mode"}
      className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-dim transition-[color,transform,background-color] duration-150 ease-[var(--ease-out)] hover:text-accent active:scale-[0.92] focus-visible:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        inline
          ? ""
          : "theme-toggle-fixed fixed top-5 right-5 z-40 border border-rule bg-bg/75 text-text-mid shadow-[0_2px_10px_-2px_rgba(6,12,16,0.12)] backdrop-blur-md sm:top-6 sm:right-6"
      } ${className}`}
    >
      {/* Render nothing until the theme is known so the icon never flips
          on hydration. */}
      {theme &&
        (dark ? (
          <Sun size={16} strokeWidth={1.75} />
        ) : (
          <Moon size={16} strokeWidth={1.75} />
        ))}
    </button>
  );
}

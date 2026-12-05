"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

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

  useEffect(() => {
    setTheme(read());
    const mo = new MutationObserver(() => setTheme(read()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  const toggle = () => {
    const next: Theme = read() === "dark" ? "light" : "dark";
    const root = document.documentElement;
    /* see globals.css: suspends per-element colour fades for the switch */
    root.setAttribute("data-theme-switching", "");
    window.setTimeout(() => root.removeAttribute("data-theme-switching"), 340);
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
      className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-text-dim transition-colors duration-200 hover:text-accent focus-visible:text-accent focus-visible:outline-none ${
        inline ? "" : "theme-toggle-fixed fixed top-5 right-5 z-40 sm:top-6 sm:right-6"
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

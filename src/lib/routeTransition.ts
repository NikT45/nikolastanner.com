"use client";

import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

export type NavDirection = "forward" | "back";

interface ViewTransitionLike {
  finished: Promise<void>;
  skipTransition: () => void;
}

type DocWithVT = Document & {
  startViewTransition?: (cb: () => void | Promise<void>) => ViewTransitionLike;
};

let pendingResolve: (() => void) | null = null;
let safetyTimer: ReturnType<typeof setTimeout> | null = null;
let activeTransition: ViewTransitionLike | null = null;

/* Called from RouteTransitionListener's useLayoutEffect once Next.js commits
   the new route DOM, so the browser captures the new snapshot cleanly. */
export function flushRouteTransition() {
  if (safetyTimer) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
  if (pendingResolve) {
    /* Snap scroll immediately before the browser captures the new snapshot
       (overrides `html { scroll-behavior: smooth }` during route swap). */
    window.scrollTo({ top: 0, behavior: "instant" });
    const resolve = pendingResolve;
    pendingResolve = null;
    resolve();
  }
}

export function navigateWithTransition(
  router: AppRouterInstance,
  href: string,
  direction: NavDirection = "forward",
) {
  if (typeof document === "undefined") {
    router.push(href);
    return;
  }

  /* Same route: no-op */
  if (window.location.pathname === href) return;

  const doc = document as DocWithVT;
  if (typeof doc.startViewTransition !== "function") {
    router.push(href);
    return;
  }

  /* Interrupt any in-flight transition cleanly before starting the next one */
  if (activeTransition) {
    activeTransition.skipTransition();
    activeTransition = null;
  }
  flushRouteTransition();

  document.documentElement.dataset.navDir = direction;
  if (window.scrollY > 4) {
    document.documentElement.dataset.vtScrolled = "true";
  } else {
    delete document.documentElement.dataset.vtScrolled;
  }

  const transition = doc.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        pendingResolve = resolve;
        /* Safety cap so a cancelled/errored navigation never freezes painting */
        safetyTimer = setTimeout(flushRouteTransition, 1200);
        router.push(href, { scroll: false });
      }),
  );

  activeTransition = transition;
  transition.finished.finally(() => {
    if (activeTransition === transition) {
      activeTransition = null;
      delete document.documentElement.dataset.navDir;
      delete document.documentElement.dataset.vtScrolled;
    }
  });
}

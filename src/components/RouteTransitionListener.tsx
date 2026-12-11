"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";
import { flushRouteTransition } from "@/lib/routeTransition";

/* Releases any pending View Transition synchronously after Next.js commits
   the new route DOM and before the browser paints. */
export default function RouteTransitionListener() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    flushRouteTransition();
  }, [pathname]);
  return null;
}

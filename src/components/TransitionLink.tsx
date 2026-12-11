"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { navigateWithTransition, type NavDirection } from "@/lib/routeTransition";

type TransitionLinkProps = ComponentProps<typeof Link> & {
  direction?: NavDirection;
};

/* Drop-in Next.js Link that wraps plain left-clicks in a directional
   View Transition while preserving prefetching and modifier-key clicks. */
export default function TransitionLink({
  href,
  direction = "forward",
  onClick,
  ...rest
}: TransitionLinkProps) {
  const router = useRouter();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === "_blank"
    ) {
      return;
    }
    const url = typeof href === "string" ? href : href.pathname ?? "";
    if (!url.startsWith("/")) return;
    e.preventDefault();
    navigateWithTransition(router, url, direction);
  };

  return <Link href={href} onClick={handleClick} {...rest} />;
}

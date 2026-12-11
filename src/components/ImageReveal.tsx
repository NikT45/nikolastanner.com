"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import TransitionLink from "./TransitionLink";
import styles from "./ImageReveal.module.css";

const CARD_W = 272;
const CARD_PAD = 5;
const MARGIN = 16;

/* Hover scales the inline sticker straight up into the preview card (one
   image, true aspect ratio). With `href` the trigger navigates via View
   Transition; without, click toggles it for touch and keyboard. */
export default function ImageReveal({
  children,
  src,
  alt,
  width,
  height,
  href,
}: {
  children: ReactNode;
  src: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
  href?: string;
}) {
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);

  const root = useRef<HTMLSpanElement>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const mxRef = useRef<HTMLSpanElement>(null);
  const myRef = useRef<HTMLSpanElement>(null);
  const msRef = useRef<HTMLSpanElement>(null);
  const id = useId();

  const canHover = () => window.matchMedia("(hover: hover)").matches;
  const open = pinned || hovered;
  const aspect = width / height;

  /* At rest the card sits inside the sticker's white edge, scaled down to
     fit it exactly; open, it scales to 1 below the phrase (flipped above
     if there's no room, clamped inside the viewport). X, Y and scale go on
     separate layers so each can have its own curve. */
  const sync = useCallback(
    (isOpen: boolean) => {
      const slot = slotRef.current;
      const mx = mxRef.current;
      const my = myRef.current;
      const ms = msRef.current;
      const container = root.current;
      if (!slot || !mx || !my || !ms || !container) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cardW = Math.min(CARD_W, vw - MARGIN * 2);
      const cardH = (cardW - CARD_PAD * 2) / aspect + CARD_PAD * 2;
      ms.style.width = `${cardW}px`;

      const edge = mx.offsetLeft;
      const innerW = slot.offsetWidth - edge * 2;
      if (innerW <= 0) return;

      if (!isOpen) {
        mx.style.transform = "translateX(0px)";
        my.style.transform = "translateY(0px)";
        ms.style.transform = `scale(${(innerW / cardW).toFixed(5)})`;
        return;
      }

      const slotRect = slot.getBoundingClientRect();
      const rootRect = container.getBoundingClientRect();
      const originX = slotRect.left + edge;
      const originY = slotRect.top + edge;
      const targetLeft = Math.min(Math.max(rootRect.left, MARGIN), vw - cardW - MARGIN);
      const belowTop = rootRect.bottom + 12;
      const targetTop =
        belowTop + cardH <= vh - MARGIN ? belowTop : Math.max(MARGIN, rootRect.top - cardH - 12);

      mx.style.transform = `translateX(${(targetLeft - originX).toFixed(1)}px)`;
      my.style.transform = `translateY(${(targetTop - originY).toFixed(1)}px)`;
      ms.style.transform = "scale(1)";
    },
    [aspect],
  );

  useLayoutEffect(() => {
    sync(open);
  }, [open, sync]);

  useEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;
    const ro = new ResizeObserver(() => sync(open));
    ro.observe(slot);
    const onResize = () => sync(open);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [open, sync]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        setPinned(false);
        setHovered(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPinned(false);
        setHovered(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const inner = (
    <>
      <span className={styles.label}>{children}</span>
      <span
        ref={slotRef}
        className={styles.slot}
        style={{
          width: `calc((var(--sticker-h) - 2 * var(--sticker-edge)) * ${aspect.toFixed(5)} + 2 * var(--sticker-edge))`,
        }}
      >
        <span className={styles.frame} aria-hidden="true" />
        <span ref={mxRef} className={styles.mx}>
          <span ref={myRef} className={styles.my}>
            <span ref={msRef} id={id} className={styles.ms} style={{ width: `${CARD_W}px`, transform: "scale(0.06)" }}>
              <span className={styles.shadow} aria-hidden="true" />
              <span className={styles.clip} style={{ display: "block" }}>
                <img src={src} alt={open ? alt : ""} width={width} height={height} />
              </span>
            </span>
          </span>
        </span>
      </span>
    </>
  );

  return (
    <>
      <span
        ref={root}
        className={styles.root}
        data-open={open}
        /* Pointer events, not mouse events: mouse-enter handlers make iOS
           Safari treat the first tap as a hover, so a link would need two
           taps. Touch pointers are ignored, so a tap navigates at once. */
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch" && canHover()) setHovered(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") setHovered(false);
        }}
      >
        {href ? (
          <TransitionLink
            href={href}
            direction="forward"
            className={styles.trigger}
            onFocus={() => canHover() && setHovered(true)}
            onBlur={() => setHovered(false)}
          >
            {inner}
          </TransitionLink>
        ) : (
          <button
            type="button"
            className={styles.trigger}
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setPinned((p) => !p)}
            onFocus={() => canHover() && setHovered(true)}
            onBlur={() => setHovered(false)}
          >
            {inner}
          </button>
        )}
      </span>
    </>
  );
}

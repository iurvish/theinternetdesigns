"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { FOCUS, RAISED } from "./styles";

/**
 * A horizontal strip with arrows for a mouse. Touch and trackpads just scroll
 * it. The arrows sit beside the scroller, not in it, so a strip inside a link
 * still has working buttons.
 */
export function Scroller({
  children,
  wrap,
  className,
  arrowsClassName,
  label,
}: {
  children: ReactNode;
  /** Wraps the scrolling part, e.g. in a link. */
  wrap?: (strip: ReactNode) => ReactNode;
  className?: string;
  /** Where the arrows sit vertically: the middle of the images, not the row. */
  arrowsClassName?: string;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const left = el.scrollLeft > 4;
      const right = el.scrollLeft < el.scrollWidth - el.clientWidth - 4;
      setEdges((prev) =>
        prev.left === left && prev.right === right ? prev : { left, right },
      );
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const page = (direction: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    el.scrollBy({
      left: direction * el.clientWidth * 0.8,
      behavior: reduce.matches ? "auto" : "smooth",
    });
  };

  const strip = (
    <div
      ref={ref}
      // Chrome makes scrollers focusable; the items inside already are.
      tabIndex={-1}
      className={cn(
        "flex overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {children}
    </div>
  );

  return (
    <div className="group/scroller relative">
      {wrap ? wrap(strip) : strip}
      {(["left", "right"] as const).map((side) => (
        <button
          key={side}
          type="button"
          onClick={() => page(side === "left" ? -1 : 1)}
          disabled={!edges[side]}
          aria-label={`${side === "left" ? "Back" : "Forward"} in ${label}`}
          className={cn(
            "absolute top-1/2 z-10 -mt-5 hidden size-10 items-center justify-center rounded-full text-ink pointer-fine:flex",
            side === "left" ? "left-3" : "right-3",
            RAISED,
            "opacity-0 transition-[opacity,scale] duration-150 ease-out active:scale-[0.96] motion-reduce:active:scale-100",
            "enabled:focus-visible:opacity-100 enabled:group-hover/scroller:opacity-100 disabled:pointer-events-none",
            arrowsClassName,
            FOCUS,
          )}
        >
          {side === "left" ? (
            <ChevronLeft className="size-[1.125rem]" strokeWidth={2} />
          ) : (
            <ChevronRight className="size-[1.125rem]" strokeWidth={2} />
          )}
        </button>
      ))}
    </div>
  );
}

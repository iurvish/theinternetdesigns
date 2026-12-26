"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type PillItem = { slug: string; name: string };

/** Raised Paper stack — the chips carry it. */
const CHIP_SHADOW =
  "shadow-[0_0_0_0.5px_rgba(0,0,0,0.09),0_3px_6px_-2px_rgba(0,0,0,0.02),0_1px_1px_0_rgba(0,0,0,0.04)]";

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink/35";

/** Scroll fade on the chip rail — matches the canvas it sits on. */
const CATEGORY_EDGE_FADE = "w-10 from-canvas";

export function PillRail({
  categories,
  active,
  onSelect,
  hrefFor,
  onPrefetch,
  className,
}: {
  categories: readonly PillItem[];
  active: string;
  onSelect?: (slug: string) => void;
  /** Chips that are pages rather than filters: each renders as a link. */
  hrefFor?: (slug: string) => string;
  onPrefetch?: (slug: string) => void;
  className?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      setEdges({
        left: el.scrollLeft > 4,
        right: el.scrollLeft < el.scrollWidth - el.clientWidth - 4,
      });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [categories]);

  return (
    <div className={cn("relative min-w-0", className)}>
      {/* One line, always. Tight padding and a 0.5rem gap are what let all
          twelve fit without scrolling on a normal desktop; past that it
          scrolls under the edge fades rather than wrapping.

          `overflow-x: auto` computes the cross axis to `auto` as well — there
          is no way to scroll one axis and leave the other visible — so the
          scroller was clipping the chips' drop shadows flat against its top
          and bottom edges. The padding gives the shadow room inside the clip
          box and the matching negative margin keeps the row's outer size and
          the chips' position unchanged. */}
      <div
        ref={scrollRef}
        className="-mx-1.5 -my-2 flex items-center gap-2 overflow-x-auto px-1.5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <Pill
          label="All"
          active={active === "all"}
          href={hrefFor?.("all")}
          onClick={() => onSelect?.("all")}
          onPrefetch={() => onPrefetch?.("all")}
        />
        {categories.map((c) => (
          <Pill
            key={c.slug}
            label={c.name}
            active={active === c.slug}
            href={hrefFor?.(c.slug)}
            onClick={() => onSelect?.(c.slug)}
            onPrefetch={() => onPrefetch?.(c.slug)}
          />
        ))}
      </div>
      {/* Paper 6X-0 — edge fades when the rail scrolls */}
      <div
        className={cn(
          "pointer-events-none absolute -inset-y-2 -left-1.5 z-[1] bg-gradient-to-r to-transparent transition-opacity duration-200",
          CATEGORY_EDGE_FADE,
          edges.left ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        className={cn(
          "pointer-events-none absolute -inset-y-2 -right-1.5 z-[1] bg-gradient-to-l to-transparent transition-opacity duration-200",
          CATEGORY_EDGE_FADE,
          edges.right ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

function Pill({
  label,
  active,
  href,
  onClick,
  onPrefetch,
}: {
  label: string;
  active: boolean;
  href?: string;
  onClick: () => void;
  onPrefetch?: () => void;
}) {
  const className = cn(
    "flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3 text-[0.8125rem] font-medium tracking-tight",
    CHIP_SHADOW,
    // Weight is constant; only the fill and the ink move.
    "transition-[background-color,color,transform] duration-150 ease-out",
    "active:scale-[0.96] motion-reduce:active:scale-100",
    FOCUS_RING,
    active
      ? "bg-chip-on text-chip-on-fg"
      // ink-2, not ink-3: on a chip this light the old #707275 came in at
      // 4.31:1, under AA. Lightness is the only channel that moved.
      : "bg-chip text-ink-2 hover:bg-chip-hover hover:text-ink",
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={className}
      >
        {label}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={onPrefetch}
      onFocus={onPrefetch}
      aria-pressed={active}
      className={className}
    >
      {label}
    </button>
  );
}

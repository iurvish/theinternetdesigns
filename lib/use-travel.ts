"use client";

import { useLayoutEffect, useRef } from "react";
import { animate, type AnimationOptions } from "motion/react";

type Spot = { x: number; y: number; w: number; el: Element; at: number };

/** Where each marker was when it was last taken down, by id. */
const last = new Map<string, Spot>();
/** A handover happens inside one commit; anything older is a different visit. */
const FRESH_MS = 100;

/**
 * Slides a "you are here" marker from the item it was on to the item it's on
 * now. Render it inside the active item and give their shared container
 * `data-travel-root`.
 *
 * Not `layoutId`: Motion tracks those in page coordinates, and these live in
 * pinned chrome. Changing section also resets the page's scroll, so the marker
 * flew in from as far away as you had scrolled. Measuring against the container
 * can't see the scroll at all, and it still works when the whole sidebar is
 * replaced along with the page.
 */
export function useTravel<T extends HTMLElement>(
  id: string,
  transition: AnimationOptions,
) {
  const ref = useRef<T>(null);
  const options = useRef(transition);

  useLayoutEffect(() => {
    const el = ref.current;
    const root = el?.closest("[data-travel-root]");
    if (!el || !root) return;
    const measure = () => {
      const a = el.getBoundingClientRect();
      const b = root.getBoundingClientRect();
      return { x: a.left - b.left, y: a.top - b.top, w: a.width };
    };

    const from = last.get(id);
    const to = measure();
    const handover =
      from &&
      from.el !== el &&
      performance.now() - from.at < FRESH_MS &&
      to.w > 0 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (handover) {
      const resized = Math.abs(from.w - to.w) > 0.5;
      // `animate` first draws on the next frame; without this the marker shows at
      // its destination for one frame before setting off.
      el.style.transform = `translate(${from.x - to.x}px, ${from.y - to.y}px)`;
      if (resized) el.style.width = `${from.w}px`;
      void animate(
        el,
        {
          x: [from.x - to.x, 0],
          y: [from.y - to.y, 0],
          // Width, not scale, which would squash the rounded ends.
          ...(resized ? { width: [from.w, to.w] } : null),
        },
        options.current,
      ).then(() => {
        el.style.width = "";
      });
    }

    return () => {
      // Mid-flight or not, the next one starts from where this one is seen.
      const now = measure();
      if (now.w > 0) last.set(id, { ...now, el, at: performance.now() });
    };
  }, [id]);

  return ref;
}

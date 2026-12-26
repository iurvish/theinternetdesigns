"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

/**
 * What the two lightboxes have in common: the design one (`post-overlay.tsx`)
 * and the app screen one (`features/apps/screen-viewer.tsx`). They hold
 * different things but have to look and move as one surface.
 */

/**
 * Motion vocabulary — pulled from the repo's animation skill so every surface
 * shares one feel. Springs for anything spatial, quick eases for opacity.
 */
export const OPEN_MORPH = { type: "spring", duration: 0.5, bounce: 0.12 } as const;
export const SLIDE = { type: "spring", duration: 0.42, bounce: 0.12 } as const;
export const FADE = { duration: 0.2, ease: [0.23, 1, 0.32, 1] } as const;
export const DRAWER = { duration: 0.4, ease: [0.32, 0.72, 0, 1] } as const;

// Backdrop / ambient fade on close is stretched to ~match the reverse morph, so
// the grid card lands exactly as the scrim clears — one unified exit, never a
// "card still flying home" after the overlay has visually closed.
export const CLOSE_FADE = { duration: 0.42, ease: [0.33, 0, 0.2, 1] } as const;
/** How long the exit takes in all, before the overlay can be torn down. */
export const CLOSE_MS = 460;

/** Neighbours shrink so the centre slide is the focus. */
export const PEEK_SCALE = 0.76;

export const FRAME_SHADOW =
  "0 4px 20px -2px rgba(0,0,0,0.10), 0 2px 6px -1px rgba(0,0,0,0.06)";

/** Info — bottom drawer on mobile, right sidebar on desktop. */
export const OVERLAY_PANEL =
  "z-30 flex shrink-0 flex-col bg-[#f7f7f7] rounded-t-2xl border-t border-[#e3e5e8] shadow-[0_-4px_24px_-4px_rgba(0,0,0,0.08)] md:absolute md:inset-y-0 md:right-0 md:w-[340px] md:overflow-y-auto md:rounded-none md:border-l md:border-t-0 md:p-4 md:shadow-none";

export function OverlayBackdrop({
  closing,
  onClick,
}: {
  closing: boolean;
  onClick: () => void;
}) {
  return (
    <>
      <motion.div
        className="absolute inset-0 bg-black/30 backdrop-blur-[16px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: closing ? 0 : 1 }}
        transition={closing ? CLOSE_FADE : FADE}
        onClick={onClick}
      />

      {/* Ambient light streaks (decorative) */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden mix-blend-soft-light"
        initial={{ opacity: 0 }}
        animate={{ opacity: closing ? 0 : 1 }}
        transition={closing ? CLOSE_FADE : { duration: 0.5 }}
      >
        <div className="absolute -left-40 -top-40 h-[900px] w-[520px] rotate-[-60deg] rounded-full bg-white/40 blur-[120px]" />
        <div className="absolute left-1/3 -top-60 h-[1000px] w-[620px] rotate-[-55deg] rounded-full bg-white/30 blur-[140px]" />
        <div className="absolute right-10 -top-40 h-[900px] w-[520px] rotate-[-115deg] rounded-full bg-white/30 blur-[120px]" />
      </motion.div>
    </>
  );
}

export function OverlayRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[#e3e5e8] py-3 text-sm shadow-[0px_1px_0px_0px_white]">
      <span className="text-[#717376]">{label}</span>
      <div className="text-sm">{children}</div>
    </div>
  );
}

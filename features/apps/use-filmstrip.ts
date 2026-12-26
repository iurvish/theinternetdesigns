"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  type AnimationPlaybackControls,
  type PanInfo,
} from "motion/react";

/**
 * A whisker under critical damping: it arrives without wobbling, and because
 * it's defined by stiffness and not by a duration, it carries on at whatever
 * speed the hand let go.
 */
const SETTLE = {
  type: "spring",
  stiffness: 210,
  damping: 28,
  // In slides, not pixels: the defaults would stop it visibly short.
  restDelta: 0.0005,
  restSpeed: 0.005,
} as const;

/** How far ahead a release looks, in seconds, and at most in slides. */
const LOOK_AHEAD = 0.12;
const MAX_THROW = 1;
/** Faster than this always turns the page, however short the swipe. */
const FLICK_PX_S = 350;
/** A trackpad says nothing when fingers lift; silence this long means it. */
const WHEEL_IDLE_MS = 90;
/** Held arrow keys would otherwise hit the browser's limit on URL updates. */
const COMMIT_MS = 200;

/** Past either end the strip gives less and less, up to this many slides. */
const GIVE = 0.45;
const stretch = (d: number) => (GIVE * d) / (GIVE + d);
const unstretch = (y: number) => (GIVE * y) / Math.max(0.01, GIVE - y);

type Wheel = {
  phase: "idle" | "follow" | "coast";
  at: number;
  recent: { d: number; t: number }[];
  /** Quietest it has been while coasting, to notice a fresh push. */
  floor: number;
  timer?: number;
};

/**
 * One number runs the whole strip: `pos`, the slide in the middle, fractions
 * included. A finger, a trackpad and the arrow keys all just move it, so any of
 * them can take over from another mid-flight without a jump.
 */
export function useFilmstrip({
  rootRef,
  count,
  start,
  enabled,
  stepSize,
  onCommit,
  onTurn,
  onEdge,
}: {
  /** Where trackpad swipes are picked up. */
  rootRef: RefObject<HTMLElement | null>;
  count: number;
  start: number;
  enabled: boolean;
  /** Pixels between the slides either side of `pos`. */
  stepSize: (pos: number) => number;
  /** The strip has a new resting place. */
  onCommit: (index: number) => void;
  onTurn: () => void;
  onEdge: () => void;
}) {
  const pos = useMotionValue(start);
  const [center, setCenter] = useState(start);
  /** Where it's resting or headed. */
  const [target, setTarget] = useState(start);
  const goal = useRef(start);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const commitTimer = useRef<number | undefined>(undefined);
  /** Position under the hand before the ends resist, and where it began. */
  const hand = useRef({ raw: start, from: start });
  /** A drag ends in a click; this is how that click is told apart. */
  const dragging = useRef(false);
  const wheel = useRef<Wheel>({ phase: "idle", at: 0, recent: [], floor: 0 });

  const last = count - 1;
  const clamp = useCallback(
    (n: number) => Math.min(last, Math.max(0, n)),
    [last],
  );

  useMotionValueEvent(pos, "change", (p) => setCenter(clamp(Math.round(p))));

  const settle = useCallback(
    (to: number, velocity?: number) => {
      const next = clamp(to);
      if (next !== goal.current) {
        goal.current = next;
        setTarget(next);
        onTurn();
        window.clearTimeout(commitTimer.current);
        commitTimer.current = window.setTimeout(
          () => onCommit(next),
          COMMIT_MS,
        );
      }
      run.current?.stop();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        pos.jump(next);
        return;
      }
      run.current = animate(
        pos,
        next,
        velocity === undefined ? SETTLE : { ...SETTLE, velocity },
      );
    },
    [clamp, onCommit, onTurn, pos],
  );

  /** Arrow keys and buttons. Counts from the goal, so quick presses add up. */
  const step = useCallback(
    (delta: number) => {
      const to = goal.current + delta;
      if (to < 0 || to > last) onEdge();
      else settle(to);
    },
    [last, onEdge, settle],
  );

  const grab = useCallback(() => {
    run.current?.stop();
    const p = pos.get();
    hand.current = {
      raw:
        p < 0 ? -unstretch(-p) : p > last ? last + unstretch(p - last) : p,
      from: goal.current,
    };
  }, [last, pos]);

  const drag = useCallback(
    (px: number) => {
      const h = hand.current;
      h.raw -= px / stepSize(pos.get());
      pos.set(
        h.raw < 0
          ? -stretch(-h.raw)
          : h.raw > last
            ? last + stretch(h.raw - last)
            : h.raw,
      );
    },
    [last, pos, stepSize],
  );

  const release = useCallback(
    (pxPerSecond: number) => {
      const p = pos.get();
      const speed = -pxPerSecond / stepSize(p);
      const thrown = Math.min(
        MAX_THROW,
        Math.max(-MAX_THROW, speed * LOOK_AHEAD),
      );
      let to = Math.round(p + thrown);
      if (to === hand.current.from && Math.abs(pxPerSecond) > FLICK_PX_S) {
        to += Math.sign(speed);
      }
      to = clamp(to);
      // Any faster than this and the spring would sail past the slide.
      const limit = 13 * Math.abs(to - p);
      settle(to, Math.min(limit, Math.max(-limit, speed)));
    },
    [clamp, pos, settle, stepSize],
  );

  const onWheel = useEffectEvent((e: WheelEvent) => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    // Also what stops the browser reading it as "go back".
    e.preventDefault();
    if (!enabled) return;

    const w = wheel.current;
    const d = e.deltaX * (e.deltaMode === 1 ? 16 : 1);
    const size = Math.abs(d);
    if (e.timeStamp - w.at > WHEEL_IDLE_MS * 1.5) w.phase = "idle";
    w.at = e.timeStamp;

    if (w.phase === "coast") {
      // The trackpad keeps sending its own momentum after the fingers lift.
      // The spring has taken over by then, so skip it until it picks up again,
      // which only fingers can do.
      const turned =
        size > 4 && Math.sign(d) !== Math.sign(w.recent.at(-1)?.d ?? d);
      if (!turned && size < w.floor * 1.5 + 6) {
        w.floor = Math.min(w.floor, size);
        return;
      }
      w.phase = "idle";
    }
    if (w.phase === "idle") {
      w.phase = "follow";
      w.recent = [];
      grab();
    }

    drag(-d);
    w.recent = [...w.recent.slice(-4), { d, t: e.timeStamp }];

    const speed = () => {
      const first = w.recent[0]!;
      const seconds = (e.timeStamp - first.t) / 1000;
      const moved = w.recent.slice(1).reduce((sum, r) => sum + r.d, 0);
      return seconds > 0 ? -moved / seconds : 0;
    };

    // Momentum only ever fades, and evenly. Five in a row is the fingers gone.
    const fading =
      w.recent.length === 5 &&
      w.recent.every(
        (r, i) => i === 0 || Math.abs(r.d) <= Math.abs(w.recent[i - 1]!.d),
      ) &&
      size < Math.abs(w.recent[0]!.d) * 0.92;

    window.clearTimeout(w.timer);
    if (fading) {
      w.phase = "coast";
      w.floor = size;
      release(speed());
    } else {
      w.timer = window.setTimeout(() => {
        w.phase = "idle";
        release(0);
      }, WHEEL_IDLE_MS);
    }
  });

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const listener = (e: WheelEvent) => onWheel(e);
    // React's own wheel handlers are passive and can't prevent anything.
    el.addEventListener("wheel", listener, { passive: false });
    return () => el.removeEventListener("wheel", listener);
  }, [rootRef]);

  /** Drops what's pending: a late URL update would reopen a closed viewer. */
  const cancel = useCallback(() => {
    window.clearTimeout(commitTimer.current);
    window.clearTimeout(wheel.current.timer);
  }, []);
  useEffect(
    () => () => {
      cancel();
      run.current?.stop();
    },
    [cancel],
  );

  const panHandlers = {
    onPanStart: () => {
      if (!enabled) return;
      dragging.current = true;
      grab();
    },
    onPan: (_: PointerEvent, info: PanInfo) => {
      if (enabled && dragging.current) drag(info.delta.x);
    },
    onPanEnd: (_: PointerEvent, info: PanInfo) => {
      if (!dragging.current) return;
      if (enabled) release(info.velocity.x);
      window.setTimeout(() => (dragging.current = false), 0);
    },
  };

  const wasDragged = useCallback(() => dragging.current, []);

  return { pos, center, target, step, settle, cancel, panHandlers, wasDragged };
}

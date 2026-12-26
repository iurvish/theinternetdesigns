"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  usePresence,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Check, ChevronDown, Download, Link2 } from "lucide-react";
import { toast } from "sonner";
import {
  CHROME_REVEAL,
  CopyChip,
} from "@/features/posts/overlay-media-chrome";
import {
  CLOSE_FADE,
  CLOSE_MS,
  DRAWER,
  FADE,
  FRAME_SHADOW,
  OPEN_MORPH,
  OVERLAY_PANEL,
  OverlayBackdrop,
  OverlayRow,
  PEEK_SCALE,
} from "@/features/posts/overlay-parts";
import { OverlayMediaNav } from "@/features/posts/media-nav-pill";
import { playMediaSwitch, playOverlayClose } from "@/lib/tiks-sounds";
import { cn } from "@/lib/utils";
import { AppIcon } from "./app-icon";
import { copyImage } from "./copy-image";
import { DEVICE_SCALE, slugify } from "./paths";
import { useFilmstrip } from "./use-filmstrip";
import { useMediaQuery } from "./use-media-query";
import type { useViewer, ViewerItem } from "./use-viewer";

/** Room kept clear above the frame, and below it for the arrows. */
const STAGE_TOP = 28;
const STAGE_BOTTOM = 84;
/** Slides kept either side of the middle: two in view, one on its way in. */
const REACH = 3;

type Stage = { left: number; top: number; w: number; h: number };

/**
 * The design lightbox, holding app screens: the grid's items are the filmstrip.
 * Shares its look and motion with `post-overlay.tsx` through `overlay-parts`.
 */
export function ScreenViewer({
  viewer,
}: {
  viewer: ReturnType<typeof useViewer>;
}) {
  const { items, index, step, close } = viewer;
  return (
    <AnimatePresence>
      {items[index] ? (
        <Lightbox
          key="viewer"
          items={items}
          index={index}
          onStep={step}
          onClose={close}
        />
      ) : null}
    </AnimatePresence>
  );
}

const tileOf = (item: ViewerItem) =>
  document.querySelector<HTMLElement>(`[data-tile="${CSS.escape(item.tile)}"]`);

/** Where an item sits in the grid, if it's on screen to fly to or from. */
function tileRect(item: ViewerItem): DOMRect | null {
  const rect = tileOf(item)?.getBoundingClientRect();
  if (!rect?.width) return null;
  const visible = rect.bottom > 0 && rect.top < window.innerHeight;
  return visible ? rect : null;
}

function frameSize(item: ViewerItem, stage: Stage, isMobile: boolean) {
  const maxH = Math.max(120, stage.h - STAGE_TOP - STAGE_BOTTOM);
  const maxW = stage.w * (isMobile ? 0.86 : 0.58);
  // An element stays near the size it was on the phone; blown up to fill the
  // stage it's a blur.
  const natural = item.element
    ? (item.width / DEVICE_SCALE) * 1.35
    : Infinity;
  const w = Math.min(maxW, natural, (maxH * item.width) / item.height);
  return { w, h: (w * item.height) / item.width };
}

function Lightbox({
  items,
  index,
  onStep,
  onClose,
}: {
  items: ViewerItem[];
  index: number;
  onStep: (key: string) => void;
  onClose: () => void;
}) {
  const [isPresent, safeToRemove] = usePresence();
  const closing = !isPresent;
  const isMobile = useMediaQuery("(max-width: 767px)");
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // Slides wait for this: the opening morph is worked out once, on their first
  // render, so a guessed size would send it to the wrong place.
  const [stage, setStage] = useState<Stage | null>(null);
  const [opened] = useState(() => ({
    key: items[index]!.key,
    from: tileRect(items[index]!),
  }));
  const [settled, setSettled] = useState(false);
  const [shake, setShake] = useState(false);
  const shakeTimer = useRef<number | undefined>(undefined);

  const film = useMemo<Film>(
    () => ({
      sizes: stage ? items.map((i) => frameSize(i, stage, isMobile)) : [],
      gap: stage ? Math.min(56, stage.w * 0.05) : 0,
    }),
    [items, stage, isMobile],
  );
  const stepSize = useCallback(
    (pos: number) => {
      const from = Math.min(items.length - 2, Math.max(0, Math.floor(pos)));
      if (items.length < 2 || !film.sizes.length) return 300;
      // How far the middle slide travels, so it stays under the finger.
      return Math.abs(slideX(film, from, from + 1));
    },
    [film, items.length],
  );
  const onCommit = useCallback(
    (i: number) => onStep(items[i]!.key),
    [items, onStep],
  );
  const onEdge = useCallback(() => {
    setShake(true);
    window.clearTimeout(shakeTimer.current);
    shakeTimer.current = window.setTimeout(() => setShake(false), 420);
  }, []);
  const { pos, center, target, step, settle, cancel, panHandlers, wasDragged } =
    useFilmstrip({
      rootRef,
      count: items.length,
      start: index,
      enabled: !closing && stage !== null,
      stepSize,
      onCommit,
      onTurn: playMediaSwitch,
      onEdge,
    });
  // While it moves, everything describes the slide nearest the middle.
  const item = items[closing ? target : center]!;

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const { left, top, width, height } = el.getBoundingClientRect();
      setStage({ left, top, w: width, h: height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setSettled(true), 560);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(shakeTimer.current);
    };
  }, []);

  // The page behind can't be scrolled, tabbed into or read out, and focus goes
  // back to the tile it came from.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const page = document.querySelector("main");
    const overflow = document.body.style.overflow;
    rootRef.current?.focus({ preventScroll: true });
    page?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    return () => {
      page?.removeAttribute("inert");
      document.body.style.overflow = overflow;
      before?.focus({ preventScroll: true });
    };
  }, []);

  // It's the tile itself that opens, so its place in the grid stays empty until
  // it lands back there.
  useLayoutEffect(() => {
    const tile = tileOf(item);
    if (!tile) return;
    tile.style.visibility = "hidden";
    return () => {
      tile.style.visibility = "";
    };
  }, [item]);

  useEffect(() => {
    if (isPresent) return;
    cancel();
    const id = window.setTimeout(safeToRemove, CLOSE_MS);
    return () => window.clearTimeout(id);
  }, [isPresent, safeToRemove, cancel]);

  const requestClose = useCallback(() => {
    cancel();
    playOverlayClose();
    onClose();
  }, [cancel, onClose]);

  useEffect(() => {
    if (closing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") requestClose();
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closing, step, requestClose]);

  // Read once, as it starts closing.
  const home = useMemo(() => (closing ? tileRect(item) : null), [closing, item]);

  /** The transform that puts a slide exactly over its tile. */
  const over = (rect: DOMRect, w: number) => ({
    x: rect.left + rect.width / 2 - (stage!.left + stage!.w / 2),
    y: rect.top + rect.height / 2 - (stage!.top + centreY(stage!)),
    scale: rect.width / w,
  });

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.app.name}: ${item.name}`}
      tabIndex={-1}
      data-screen-viewer=""
      className={cn(
        "fixed inset-0 z-[100] flex flex-col outline-none md:block",
        closing && "pointer-events-none",
      )}
    >
      <OverlayBackdrop closing={closing} onClick={requestClose} />

      <motion.div
        ref={stageRef}
        className="relative z-10 min-h-0 flex-1 touch-pan-y select-none md:absolute md:inset-y-0 md:left-0 md:right-[340px]"
        onClick={requestClose}
        // Letting go of a drag is also a click, on whatever is under it.
        onClickCapture={(e) => {
          if (wasDragged()) e.stopPropagation();
        }}
        {...panHandlers}
      >
        {film.sizes.length
          ? items
              .slice(Math.max(0, center - REACH), center + REACH + 1)
              .map((slide, n) => {
                const i = Math.max(0, center - REACH) + n;
                const active = i === (closing ? target : center);
                const { w, h } = film.sizes[i]!;
                const flying = !settled && slide.key === opened.key;
                return (
                  <Slide
                    key={slide.key}
                    pos={pos}
                    film={film}
                    index={i}
                    top={centreY(stage!) - h / 2}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!active) settle(i);
                    }}
                  >
                    <motion.div
                      className={cn("size-full", !active && "cursor-pointer")}
                      initial={
                        flying && opened.from
                          ? { ...over(opened.from, w), opacity: 1 }
                          : { x: 0, y: 0, scale: 1, opacity: 0 }
                      }
                      animate={
                        !closing
                          ? { x: 0, y: 0, scale: 1, opacity: 1 }
                          : active && home
                            ? { ...over(home, w), opacity: 1 }
                            : { x: 0, y: 0, scale: 0.96, opacity: 0 }
                      }
                      transition={
                        closing
                          ? {
                              ...OPEN_MORPH,
                              bounce: 0,
                              opacity: active ? CLOSE_FADE : FADE,
                            }
                          : {
                              ...OPEN_MORPH,
                              // Neighbours show up once the opened one is on
                              // its way.
                              opacity: {
                                ...FADE,
                                delay: settled || flying ? 0 : 0.24,
                              },
                            }
                      }
                    >
                      <Frame
                        item={slide}
                        // Ready before it's needed, and never swapped in while
                        // the strip is moving past.
                        sharp={Math.abs(i - target) <= 1}
                        active={active && !closing}
                      />
                    </motion.div>
                  </Slide>
                );
              })
          : null}

        {!closing ? (
          <motion.div
            className="absolute inset-x-0 bottom-3 z-40 mx-auto flex w-fit sm:bottom-5"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...FADE, delay: 0.3 }}
            onClick={(e) => e.stopPropagation()}
          >
            <OverlayMediaNav
              shake={shake}
              atStart={target === 0}
              atEnd={target === items.length - 1}
              mediaLabel={
                items.length > 1 ? `${center + 1}/${items.length}` : null
              }
              onBack={() => step(-1)}
              onForward={() => step(1)}
            />
          </motion.div>
        ) : null}
      </motion.div>

      <motion.aside
        // Remounted when the layout flips, so it never slides in from the side
        // it was on before.
        key={isMobile ? "drawer" : "side"}
        className={OVERLAY_PANEL}
        initial={isMobile ? { y: "100%", opacity: 0 } : { x: 360, opacity: 0 }}
        animate={
          isMobile
            ? { y: closing ? "100%" : 0, opacity: closing ? 0 : 1 }
            : { x: closing ? 360 : 0, opacity: closing ? 0 : 1 }
        }
        transition={DRAWER}
      >
        <Info item={item} compact={isMobile} onClose={requestClose} />
      </motion.aside>
    </div>,
    document.body,
  );
}

/** The frame sits a little high, clear of the arrows under it. */
const centreY = (stage: Stage) =>
  STAGE_TOP + (stage.h - STAGE_TOP - STAGE_BOTTOM) / 2;

type Film = { sizes: { w: number; h: number }[]; gap: number };

/** Where slide `i` sits, from the middle, while slide `at` is the open one. */
function slideX({ sizes, gap }: Film, i: number, at: number): number {
  if (i === at) return 0;
  const side = i > at ? 1 : -1;
  let x = sizes[at]!.w / 2 + gap;
  for (let j = at + side; j !== i; j += side) {
    x += sizes[j]!.w * PEEK_SCALE + gap;
  }
  return side * (x + (sizes[i]!.w * PEEK_SCALE) / 2);
}

/** Same, for a strip caught between two slides. */
function slideXAt(film: Film, i: number, pos: number): number {
  const last = film.sizes.length - 1;
  if (last === 0) return -pos * (film.sizes[0]!.w / 2 + film.gap);
  // Past an end, carry on in a straight line from the last pair.
  const from = Math.min(last - 1, Math.max(0, Math.floor(pos)));
  const a = slideX(film, i, from);
  return a + (slideX(film, i, from + 1) - a) * (pos - from);
}

/** One place on the strip, driven by `pos` alone so moving it never renders. */
function Slide({
  pos,
  film,
  index,
  top,
  onClick,
  children,
}: {
  pos: MotionValue<number>;
  film: Film;
  index: number;
  top: number;
  onClick: (e: MouseEvent<HTMLDivElement>) => void;
  children: ReactNode;
}) {
  const { w, h } = film.sizes[index]!;
  const x = useTransform(pos, (p) => slideXAt(film, index, p));
  const scale = useTransform(
    pos,
    (p) => 1 - (1 - PEEK_SCALE) * Math.min(1, Math.abs(index - p)),
  );
  const zIndex = useTransform(pos, (p) => 30 - Math.round(Math.abs(index - p)));
  return (
    <motion.div
      className="absolute left-1/2 will-change-transform"
      style={{ width: w, height: h, marginLeft: -w / 2, top, x, scale, zIndex }}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
}

function Frame({
  item,
  sharp,
  active,
}: {
  item: ViewerItem;
  sharp: boolean;
  active: boolean;
}) {
  return (
    <div
      className={cn(
        "group/stage relative size-full overflow-hidden bg-cover",
        item.element ? "rounded-xl" : "rounded-[1.375rem]",
      )}
      style={{
        boxShadow: FRAME_SHADOW,
        // The grid's thumbnail is already loaded, and it's exactly the size a
        // neighbour is shown at. The full image goes on top of it.
        backgroundImage: `url("${item.thumb}")`,
      }}
    >
      {sharp || active ? (
        <Image
          src={item.full}
          alt={active ? `${item.app.name}: ${item.name}` : ""}
          width={item.width}
          height={item.height}
          unoptimized
          loading="eager"
          decoding="async"
          draggable={false}
          className="size-full select-none object-cover"
        />
      ) : null}
      {active ? (
        <div className={cn("absolute right-3 top-3", CHROME_REVEAL)}>
          <CopyChip
            onCopy={async () => {
              const ok = await copyImage(item.full);
              if (!ok) {
                toast.error("Couldn’t copy the image. Try downloading it.");
              }
              return ok;
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

function Info({
  item,
  compact,
  onClose,
}: {
  item: ViewerItem;
  compact: boolean;
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const app = (
    <Link
      href={`/apps/${item.app.slug}`}
      className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink/35"
    >
      <AppIcon
        slug={item.app.slug}
        className="size-10 rounded-[0.625rem] md:size-[42px]"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[15px] font-semibold tracking-tight text-[#1f2123] md:text-base">
          {item.app.name}
        </span>
        <span className="truncate text-sm tracking-tight text-[#707275] md:text-base">
          {item.screen?.sectionName ?? item.element?.type}
        </span>
      </span>
    </Link>
  );

  if (!compact) {
    return (
      <div className="flex flex-col gap-4">
        <motion.div
          key={item.key}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={FADE}
          className="flex flex-col gap-3.5"
        >
          {app}
          <p className="text-base leading-5 tracking-tight text-pretty text-[#222426]">
            {item.name}
          </p>
        </motion.div>
        <Rows item={item} />
        <button type="button" onClick={onClose} className="sr-only">
          Close
        </button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2",
        expanded && "max-h-[46vh] overflow-y-auto",
      )}
    >
      <button
        type="button"
        onClick={() => (expanded ? setExpanded(false) : onClose())}
        aria-label={expanded ? "Hide details" : "Close"}
        className="mx-auto mb-2 flex h-5 w-full shrink-0 items-center justify-center rounded-full active:opacity-70 motion-reduce:active:opacity-100"
      >
        <span aria-hidden className="h-1 w-10 rounded-full bg-[#d1d3d6]" />
      </button>
      {app}
      <p className="mt-2 shrink-0 truncate text-[15px] leading-5 tracking-tight text-[#222426]">
        {item.name}
      </p>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="mt-2 flex w-full shrink-0 items-center justify-between py-1.5 text-left active:opacity-70 motion-reduce:active:opacity-100"
      >
        <span className="text-sm font-medium tracking-tight text-[#707275]">
          {expanded ? "Hide details" : "About this screen"}
        </span>
        <motion.span
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          className="flex size-7 items-center justify-center text-[#707275]"
        >
          <ChevronDown className="size-4" strokeWidth={2.2} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: DRAWER.ease }}
            className="shrink-0 overflow-hidden"
          >
            <Rows item={item} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const ROW_ACTION =
  "relative flex items-center gap-2.5 text-black before:absolute before:-inset-x-2 before:-inset-y-3 hover:underline";

function Rows({ item }: { item: ViewerItem }) {
  const { screen, element } = item;
  return (
    <div className="flex flex-col">
      {screen ? (
        <>
          <OverlayRow label="Screen type">
            <Link
              href={`/apps/screens/${slugify(screen.pattern)}`}
              className={ROW_ACTION}
            >
              {screen.pattern}
            </Link>
          </OverlayRow>
          <OverlayRow label="State">
            <Value>
              {screen.state}
              {screen.theme === "Dark" ? ", dark mode" : ""}
            </Value>
          </OverlayRow>
          <OverlayRow label="UI elements">
            <Value>{screen.elements.join(", ")}</Value>
          </OverlayRow>
        </>
      ) : null}
      {element ? (
        <>
          <OverlayRow label="Type">
            <Link
              href={`/apps/elements/${slugify(element.type)}`}
              className={ROW_ACTION}
            >
              {element.type}
            </Link>
          </OverlayRow>
          <OverlayRow label="From">
            <Value>{element.source}</Value>
          </OverlayRow>
        </>
      ) : null}
      <OverlayRow label="Link">
        <CopyLink key={item.key} item={item} />
      </OverlayRow>
      <OverlayRow label="Image">
        <a
          href={item.full}
          download={`${item.app.slug}-${slugify(item.name)}.webp`}
          className={ROW_ACTION}
        >
          Download
          <Download className="size-3.5" aria-hidden />
        </a>
      </OverlayRow>
    </div>
  );
}

const Value = ({ children }: { children: ReactNode }) => (
  <span className="block pl-6 text-right text-pretty text-black">
    {children}
  </span>
);

function CopyLink({ item }: { item: ViewerItem }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);
  const Icon = copied ? Check : Link2;
  return (
    <button
      type="button"
      className={ROW_ACTION}
      onClick={async () => {
        const url = `${window.location.origin}${item.home}?view=${encodeURIComponent(item.key)}`;
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        } catch {
          toast.error("Couldn’t copy the link");
        }
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
      <Icon className="size-3.5" aria-hidden />
    </button>
  );
}

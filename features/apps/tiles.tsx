"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { CopyChip } from "@/features/posts/overlay-media-chrome";
import { cn } from "@/lib/utils";
import { AppIcon } from "./app-icon";
import { copyImage } from "./copy-image";
import {
  DEVICE_SCALE,
  elementSrc,
  fullSrc,
  motionPosterSrc,
  motionSrc,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  thumbSrc,
} from "./paths";
import { Scroller } from "./scroller";
import { FOCUS, SCREEN_EDGE } from "./styles";
import type {
  AppSummary,
  ElementItem,
  FlowItem,
  MotionItem,
  ScreenItem,
} from "./types";
import { elementKey, screenKey, stepTile } from "./use-viewer";

export const SCREEN_GRID =
  "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6";
const ELEMENT_GRID =
  "grid grid-cols-1 gap-x-4 gap-y-7 sm:grid-cols-2 xl:grid-cols-3";

/** Decorative: whatever wraps it names it. */
function Phone({
  screen,
  tile,
  eager,
  className,
}: {
  screen: ScreenItem;
  /** Lets the lightbox find it, to open from and close back to. */
  tile?: string;
  eager?: boolean;
  className?: string;
}) {
  return (
    <Image
      data-tile={tile}
      src={thumbSrc(screen.app.slug, screen.id)}
      alt=""
      width={SCREEN_WIDTH}
      height={SCREEN_HEIGHT}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      draggable={false}
      className={cn(
        "block h-auto w-full bg-skel",
        SCREEN_EDGE,
        "transition-[outline-color] duration-150 ease-out",
        className,
      )}
    />
  );
}

/**
 * A picture with the lightbox's copy control over it. The control is glass, too
 * heavy to keep a hundred of around, so a tile has one only while the mouse or
 * keyboard is on it.
 */
function Tile({
  copy,
  name,
  children,
}: {
  /** What the button copies. */
  copy: string;
  name: string;
  children: ReactNode;
}) {
  const [reached, setReached] = useState(false);
  return (
    <div
      className="group/tile relative min-w-0"
      onPointerEnter={(e) => e.pointerType === "mouse" && setReached(true)}
      onPointerLeave={() => setReached(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setReached(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setReached(false);
      }}
    >
      {children}
      {reached ? (
        <div className="absolute right-2.5 top-2.5 transition-opacity duration-150 ease-out starting:opacity-0">
          <CopyChip
            label={`Copy ${name}`}
            onCopy={async () => {
              const ok = await copyImage(copy);
              if (!ok) {
                toast.error("Couldn’t copy the image. Open it to download.");
              }
              return ok;
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

export function ScreenTile({
  screen,
  tile = screenKey(screen),
  showApp,
  step,
  eager,
  onOpen,
}: {
  screen: ScreenItem;
  tile?: string;
  /** Say which app it's from, where the page mixes them. */
  showApp?: boolean;
  step?: number;
  eager?: boolean;
  onOpen: () => void;
}) {
  return (
    <Tile
      copy={fullSrc(screen.app.slug, screen.id)}
      name={screen.name}
    >
      <button
        type="button"
        onClick={onOpen}
        className={cn("block w-full rounded-[1.125rem] text-left", FOCUS)}
      >
        <Phone
          screen={screen}
          tile={tile}
          eager={eager}
          className="rounded-[1.125rem] group-hover/tile:outline-ink/30"
        />
        <span className="mt-2.5 flex items-center gap-2 px-0.5">
          {showApp ? (
            <AppIcon
              slug={screen.app.slug}
              className="size-5 rounded-[0.3125rem]"
            />
          ) : null}
          {step !== undefined ? (
            <span className="shrink-0 text-[0.8125rem] tabular-nums tracking-tight text-ink-2">
              {step}
            </span>
          ) : null}
          <span className="min-w-0 truncate text-[0.8125rem] font-medium tracking-tight text-ink">
            {screen.name}
          </span>
        </span>
      </button>
    </Tile>
  );
}

export function ScreenGrid({
  screens,
  showApp,
  eagerCount = 0,
  onOpen,
  className,
}: {
  screens: ScreenItem[];
  showApp?: boolean;
  /** How many are likely above the fold. */
  eagerCount?: number;
  onOpen: (screen: ScreenItem) => void;
  className?: string;
}) {
  return (
    <div className={cn(SCREEN_GRID, className)}>
      {screens.map((screen, i) => (
        <ScreenTile
          key={screenKey(screen)}
          screen={screen}
          showApp={showApp}
          eager={i < eagerCount}
          onOpen={() => onOpen(screen)}
        />
      ))}
    </div>
  );
}

export function ElementGrid({
  elements,
  showApp,
  eagerCount = 0,
  onOpen,
}: {
  elements: ElementItem[];
  showApp?: boolean;
  eagerCount?: number;
  onOpen: (element: ElementItem) => void;
}) {
  return (
    <div className={ELEMENT_GRID}>
      {elements.map((element, i) => (
        <Tile
          key={elementKey(element)}
          copy={elementSrc(element.app.slug, element.id)}
          name={element.name}
        >
          <button
            type="button"
            onClick={() => onOpen(element)}
            className={cn("block w-full rounded-2xl text-left", FOCUS)}
          >
            <span className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-skel p-6 transition-colors duration-150 ease-out group-hover/tile:bg-field">
              <Image
                data-tile={elementKey(element)}
                src={elementSrc(element.app.slug, element.id)}
                alt=""
                width={element.width}
                height={element.height}
                unoptimized
                loading={i < eagerCount ? "eager" : "lazy"}
                draggable={false}
                // Never larger than it was on the phone, or it stops looking
                // like the control it is.
                style={{ maxWidth: `min(100%, ${Math.round(element.width / DEVICE_SCALE)}px)` }}
                className="h-auto max-h-full w-auto rounded-lg object-contain"
              />
            </span>
            <span className="mt-2.5 flex items-center gap-2 px-0.5">
              {showApp ? (
                <AppIcon
                  slug={element.app.slug}
                  className="size-5 rounded-[0.3125rem]"
                />
              ) : null}
              <span className="min-w-0 truncate text-[0.8125rem] font-medium tracking-tight text-ink">
                {element.name}
              </span>
            </span>
          </button>
        </Tile>
      ))}
    </div>
  );
}

export function FlowRow({
  flow,
  showApp,
  eager,
  onOpen,
}: {
  flow: FlowItem;
  showApp?: boolean;
  eager?: boolean;
  onOpen: (screen: ScreenItem) => void;
}) {
  return (
    <section id={flow.slug} className="scroll-mt-24">
      <header className="mb-4 flex items-center gap-3">
        {showApp ? (
          <Link
            href={`/apps/${flow.app.slug}/flows`}
            aria-label={`${flow.app.name} flows`}
            className={cn("rounded-[0.625rem]", FOCUS)}
          >
            <AppIcon slug={flow.app.slug} className="size-10 rounded-[0.625rem]" />
          </Link>
        ) : null}
        <div className="min-w-0">
          <h2 className="truncate text-[0.9375rem] font-medium tracking-tight text-ink">
            {flow.name}
          </h2>
          <p className="text-[0.8125rem] tabular-nums tracking-tight text-ink-2">
            {showApp ? `${flow.app.name}, ` : ""}
            {flow.steps.length} steps
          </p>
        </div>
      </header>
      {/* Bleeds to the column's edges, so a long flow visibly runs on. */}
      <Scroller
        label={flow.name}
        className="-mx-3.5 scroll-px-3.5 gap-3 px-3.5 sm:gap-4"
        arrowsClassName="-mt-9"
      >
        {flow.steps.map((screen, i) => (
          <div key={screen.id} className="w-40 shrink-0 sm:w-[12.5rem]">
            <ScreenTile
              screen={screen}
              tile={stepTile(flow, screen)}
              step={i + 1}
              eager={eager && i < 5}
              onOpen={() => onOpen(screen)}
            />
          </div>
        ))}
      </Scroller>
    </section>
  );
}

export function AppCard({ app, eager }: { app: AppSummary; eager?: boolean }) {
  const href = `/apps/${app.slug}`;
  return (
    <article className="group/card min-w-0">
      <Scroller
        label={`${app.name} screens`}
        className="gap-3 rounded-[1.25rem] px-6 py-7 sm:gap-4 sm:px-8 sm:py-9"
        wrap={(strip) => (
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden
            className="block overflow-hidden rounded-[1.25rem] bg-skel transition-colors duration-150 ease-out group-hover/card:bg-field"
          >
            {strip}
          </Link>
        )}
      >
        {app.highlights.map((screen, i) => (
          <div key={screen.id} className="w-[9.5rem] shrink-0 sm:w-44">
            <Phone
              screen={screen}
              eager={eager && i < 4}
              className="rounded-2xl"
            />
          </div>
        ))}
      </Scroller>
      <Link
        href={href}
        className={cn("mt-3.5 flex items-center gap-3 rounded-xl px-1", FOCUS)}
      >
        <AppIcon slug={app.slug} className="size-11 rounded-[0.6875rem]" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.9375rem] font-medium tracking-tight text-ink">
            {app.name}
          </span>
          <span className="block truncate text-[0.8125rem] tracking-tight text-ink-2">
            {app.tagline}
          </span>
        </span>
        <span className="hidden shrink-0 text-[0.8125rem] tabular-nums tracking-tight text-ink-2 sm:block">
          {app.counts.screens} screens
        </span>
      </Link>
    </article>
  );
}

/** Plays while it's on screen, and not at all for reduced motion. */
export function MotionTile({ clip }: { clip: MotionItem }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.controls = true;
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.4 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  return (
    <figure className="min-w-0">
      <video
        ref={ref}
        src={motionSrc(clip.app.slug, clip.id)}
        poster={motionPosterSrc(clip.app.slug, clip.id)}
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        muted
        loop
        playsInline
        preload="none"
        aria-label={`${clip.name}, screen recording`}
        className={cn("block h-auto w-full rounded-[1.125rem] bg-skel", SCREEN_EDGE)}
      />
      <figcaption className="mt-2.5 truncate px-0.5 text-[0.8125rem] font-medium tracking-tight text-ink">
        {clip.name}
      </figcaption>
    </figure>
  );
}

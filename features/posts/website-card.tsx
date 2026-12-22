"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PostListItem } from "./queries";
import { siteHost } from "./site-host";

/**
 * A live frame renders at a desktop size and is scaled down to the tile, so it
 * shows the desktop layout, not the mobile breakpoint. The screenshots in
 * `public/site-shots` are taken at the same size.
 */
const FRAME_W = 1440;
const FRAME_H = 900;

/** The masonry packer needs the tile's ratio; exported so the two can't drift. */
export const WEBSITE_TILE_RATIO = FRAME_W / FRAME_H;

/** The pointer has to stay this long, so sweeping across the grid loads nothing. */
const HOVER_DELAY_MS = 250;
/** `load` waits for every subresource; heavy sites are usable well before it. */
const REVEAL_AFTER_MS = 6000;

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink/35";

export { siteHost };

/** Google's favicon service — no key, and it falls back to a globe itself. */
export function faviconFor(url: string, size = 64): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
    siteHost(url),
  )}&sz=${size}`;
}

/**
 * A still image until the reader hovers, then the real site, which they can
 * scroll and click inside the card. Only the hovered card ever runs a site:
 * a grid of live ones is what made the feed hang.
 *
 * Touch devices have no hover, so a tap opens the full-size dialog instead.
 */
export function WebsiteCard({
  post,
  siteUrl,
  onOpen,
}: {
  post: PostListItem;
  siteUrl: string;
  onOpen: () => void;
}) {
  const host = siteHost(siteUrl);
  const name = post.title?.trim() || host;

  return (
    <div
      className={cn(
        "group w-full rounded-xl border border-line-strong bg-panel p-1.5",
        "transition-[border-color] duration-150 ease-out hover:border-ink-4/40",
      )}
    >
      <LiveTile
        siteUrl={siteUrl}
        name={name}
        shot={post.siteShot ?? null}
        embeddable={post.embeddable !== false}
        onOpen={onOpen}
      />

      <button
        type="button"
        onClick={onOpen}
        aria-label={`Preview ${name}`}
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-1.5 pb-0.5 pt-2.5 text-left",
          FOCUS,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- third-party
            favicon host, not worth a remotePatterns entry for a 16px icon. */}
        <img
          src={faviconFor(siteUrl)}
          alt=""
          width={16}
          height={16}
          loading="lazy"
          className="size-4 shrink-0 rounded-[0.1875rem]"
        />
        <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-medium tracking-tight text-ink">
          {name}
        </span>
        <span className="min-w-0 shrink-0 truncate text-[0.75rem] tracking-tight text-ink-2">
          {host}
        </span>
        <ArrowUpRight
          className="size-3.5 shrink-0 text-ink-4 transition-colors duration-150 ease-out group-hover:text-ink-2"
          strokeWidth={2}
          aria-hidden
        />
      </button>
    </div>
  );
}

function LiveTile({
  siteUrl,
  name,
  shot,
  embeddable,
  onOpen,
}: {
  siteUrl: string;
  name: string;
  shot: string | null;
  embeddable: boolean;
  onOpen: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  // 0 until the pointer has settled; the tile's scale once the frame mounts.
  const [scale, setScale] = useState(0);
  const [ready, setReady] = useState(false);
  const live = scale > 0;

  const stop = () => {
    window.clearTimeout(timer.current);
    setScale(0);
    setReady(false);
  };

  // Started by movement, not `pointerenter`: scrolling the page slides cards
  // under a still pointer, and that must not load anything.
  const arm = (e: React.PointerEvent) => {
    if (!embeddable || e.pointerType !== "mouse" || live) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const width = boxRef.current?.clientWidth ?? 0;
      setScale(width / FRAME_W);
    }, HOVER_DELAY_MS);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!live || ready) return;
    const id = window.setTimeout(() => setReady(true), REVEAL_AFTER_MS);
    return () => window.clearTimeout(id);
  }, [live, ready]);

  return (
    <div
      ref={boxRef}
      onPointerMove={arm}
      onPointerLeave={stop}
      className="relative w-full overflow-hidden rounded-lg border border-line bg-skel"
      style={{ aspectRatio: `${FRAME_W} / ${FRAME_H}` }}
    >
      {shot ? (
        <Image
          src={shot}
          alt=""
          fill
          sizes="(min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover"
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center px-4 text-sm font-medium tracking-tight text-ink-2">
          {name}
        </span>
      )}

      {live ? (
        <iframe
          src={siteUrl}
          title={`${name} live preview`}
          // No top navigation and no popups: a card can't take the reader away.
          sandbox="allow-scripts allow-same-origin allow-forms"
          referrerPolicy="no-referrer"
          onLoad={() => setReady(true)}
          style={{
            width: FRAME_W,
            height: FRAME_H,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
          className={cn(
            "absolute left-0 top-0 border-0 bg-panel",
            "transition-opacity duration-200 ease-out motion-reduce:transition-none",
            // Until it shows, the wheel and clicks stay with the page.
            ready ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        />
      ) : (
        // Only while nothing is running: a tap or click on a still tile opens
        // the dialog.
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={onOpen}
          className="absolute inset-0 cursor-pointer"
        />
      )}

      {live && !ready ? (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/45"
          role="status"
          aria-label={`Loading ${name}`}
        >
          <span className="h-1 w-16 overflow-hidden rounded-full bg-white/30">
            <span className="block h-full w-2/5 animate-[site-loader_1s_ease-in-out_infinite] rounded-full bg-white motion-reduce:w-full motion-reduce:animate-pulse" />
          </span>
        </div>
      ) : null}

      {/* Without this, a card that never loads on hover looks broken. */}
      {!embeddable ? (
        <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-ink/80 px-2 py-1 text-[0.6875rem] font-medium tracking-tight text-white opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100">
          No live preview
        </span>
      ) : null}

      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${name} full screen`}
        className={cn(
          "absolute right-2 top-2 flex size-8 items-center justify-center rounded-lg bg-ink/75 text-white",
          "opacity-0 transition-[opacity,scale] duration-150 ease-out",
          "focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100",
          "active:scale-[0.96] motion-reduce:active:scale-100",
          FOCUS,
        )}
      >
        <Maximize2 className="size-4" strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}

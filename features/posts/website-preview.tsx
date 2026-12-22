"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowUpRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PostListItem } from "./queries";
import { faviconFor, siteHost } from "./website-card";

/**
 * How long to wait for the frame before assuming the site refused to be
 * embedded. A blocked frame fires no `load` in most browsers and there is no
 * event for `X-Frame-Options` / `frame-ancestors`, so a timer is the only
 * signal available from script.
 */
const FRAME_TIMEOUT_MS = 4000;

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink/35";

/**
 * Backdrop and panel move as one, so they share this: 250ms in, 170ms out.
 * CSS transitions rather than a JS spring because they retarget when the
 * dialog is closed mid-open, and keep running while the main thread is busy.
 */
const MOTION = cn(
  "duration-250 ease-[cubic-bezier(0.32,0.72,0,1)]",
  "data-ending-style:duration-[170ms] data-ending-style:ease-out",
);

export function WebsitePreview({
  post,
  siteUrl,
  open,
  onClose,
}: {
  post: PostListItem | null;
  siteUrl: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // The parent clears `post` the moment it closes, but the panel is still on
  // screen for the exit, so keep the last one to render.
  const [shown, setShown] = useState({ post, siteUrl });
  if (post && post !== shown.post) setShown({ post, siteUrl });
  // The frame waits for the entrance to finish: mounting a whole site in the
  // middle of it is what makes an opening dialog stutter.
  const [settled, setSettled] = useState(false);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      onOpenChangeComplete={setSettled}
    >
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            "fixed inset-0 z-[200] bg-ink/40 transition-opacity",
            "data-starting-style:opacity-0 data-ending-style:opacity-0",
            MOTION,
          )}
        />
        <Dialog.Popup
          data-website-preview
          initialFocus={closeRef}
          className={cn(
            "fixed inset-3 z-[200] m-auto flex max-h-[52rem] max-w-[78rem] flex-col overflow-hidden sm:inset-6",
            "rounded-2xl border border-line-strong bg-panel outline-none",
            "shadow-[0_0_0_1px_rgba(16,24,40,0.04),0_24px_48px_-12px_rgba(16,24,40,0.24)]",
            "transition-[opacity,scale,translate]",
            "data-starting-style:translate-y-2 data-starting-style:scale-[0.96] data-starting-style:opacity-0",
            "data-ending-style:translate-y-1 data-ending-style:scale-[0.98] data-ending-style:opacity-0",
            // Reduced motion keeps the fade and drops the movement.
            "motion-reduce:translate-y-0! motion-reduce:scale-100!",
            MOTION,
          )}
        >
          {shown.post && shown.siteUrl ? (
            <PreviewBody
              key={shown.post.id}
              post={shown.post}
              siteUrl={shown.siteUrl}
              settled={settled}
              closeRef={closeRef}
            />
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PreviewBody({
  post,
  siteUrl,
  settled,
  closeRef,
}: {
  post: PostListItem;
  siteUrl: string;
  settled: boolean;
  closeRef: RefObject<HTMLButtonElement | null>;
}) {
  const embeddable = post.embeddable !== false;
  const host = siteHost(siteUrl);
  const name = post.title?.trim() || host;
  const [loaded, setLoaded] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!embeddable || !settled || loaded) return;
    const id = window.setTimeout(() => setBlocked(true), FRAME_TIMEOUT_MS);
    return () => window.clearTimeout(id);
  }, [embeddable, settled, loaded]);

  return (
    <>
      {/* Browser-chrome header: who you're looking at, and the way out. */}
      <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-line px-3 sm:px-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- third-party
            favicon host; not worth a remotePatterns entry for a 20px icon. */}
        <img
          src={faviconFor(siteUrl)}
          alt=""
          width={20}
          height={20}
          className="size-5 shrink-0 rounded-[0.25rem]"
        />
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          <Dialog.Title className="truncate text-sm font-medium tracking-tight text-ink">
            {name}
          </Dialog.Title>
          <span className="hidden truncate text-[0.75rem] tracking-tight text-ink-2 sm:block">
            {host}
          </span>
        </div>

        <a
          href={siteUrl}
          target="_blank"
          rel="noreferrer noopener"
          className={cn(
            "flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-[0.8125rem] font-medium tracking-tight text-white",
            "transition-[background-color,scale] duration-150 ease-out",
            "hover:bg-[oklch(0.31_0.005_258)] active:scale-[0.96] motion-reduce:active:scale-100",
            FOCUS,
          )}
        >
          Open Site
          <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden />
        </a>

        <Dialog.Close
          ref={closeRef}
          aria-label="Close preview"
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-[0.625rem] text-ink-2",
            "transition-[background-color,color,scale] duration-150 ease-out",
            "hover:bg-chip hover:text-ink active:scale-[0.96] motion-reduce:active:scale-100",
            FOCUS,
          )}
        >
          <X className="size-[1.125rem]" strokeWidth={1.8} />
        </Dialog.Close>
      </header>

      <div className="relative min-h-0 flex-1 bg-canvas">
        {/* A skeleton, not `post.thumbnail`: that screenshot is of the
            design the post came from, not of this site, so using it here
            showed the viewer an unrelated page while the frame loaded. */}
        {!embeddable && post.siteShot ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local file.
          <img
            src={post.siteShot}
            alt={`${name} home page`}
            className="absolute inset-0 size-full object-contain object-top"
          />
        ) : !loaded ? (
          <div
            className="absolute inset-0 animate-pulse bg-skel motion-reduce:animate-none"
            aria-hidden
          />
        ) : null}

        {embeddable && settled ? (
          <iframe
            src={siteUrl}
            title={`${name} preview`}
            onLoad={() => {
              setLoaded(true);
              setBlocked(false);
            }}
            // Cross-origin, so `allow-same-origin` gives the frame its own
            // origin rather than ours — it still cannot reach this document.
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
            className={cn(
              "absolute inset-0 size-full border-0 bg-panel transition-opacity duration-300 ease-out",
              loaded ? "opacity-100" : "opacity-0",
            )}
          />
        ) : null}

        {!embeddable || (blocked && !loaded) ? (
          <FrameBlocked siteUrl={siteUrl} />
        ) : null}
      </div>
    </>
  );
}

/**
 * Plenty of sites send `X-Frame-Options: DENY` or a `frame-ancestors` CSP, and
 * nothing we do here changes that. Say so plainly and hand over the one action
 * that does work instead of leaving a white rectangle.
 */
function FrameBlocked({ siteUrl }: { siteUrl: string }) {
  return (
    <div className="absolute inset-x-0 bottom-0 flex justify-center p-4">
      <div
        role="status"
        className={cn(
          "flex max-w-xl items-center gap-3 rounded-xl border border-line-strong bg-panel px-3.5 py-3",
          "shadow-[0_8px_24px_-8px_rgba(16,24,40,0.18)]",
        )}
      >
        <p className="min-w-0 flex-1 text-[0.8125rem] leading-snug tracking-tight text-ink-2">
          <span className="font-medium text-ink">
            {siteHost(siteUrl)}{" "}
            won&rsquo;t load in a frame.
          </span>{" "}
          It blocks embedding, so visit it to see it live.
        </p>
        <a
          href={siteUrl}
          target="_blank"
          rel="noreferrer noopener"
          className={cn(
            "flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-ink px-3 text-[0.75rem] font-medium tracking-tight text-white",
            "transition-[background-color,scale] duration-150 ease-out",
            "hover:bg-[oklch(0.31_0.005_258)] active:scale-[0.96] motion-reduce:active:scale-100",
            FOCUS,
          )}
        >
          Open Site
          <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden />
        </a>
      </div>
    </div>
  );
}

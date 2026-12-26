"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { playOverlayOpen } from "@/lib/tiks-sounds";
import {
  elementSrc,
  fullSrc,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  thumbSrc,
} from "./paths";
import type { AppRef, ElementItem, FlowItem, ScreenItem } from "./types";

export type ViewerItem = {
  /** `app.id`, unique in the library and what goes in the address. */
  key: string;
  /** `data-tile` of the picture in the grid that this opened from. */
  tile: string;
  app: AppRef;
  name: string;
  full: string;
  thumb: string;
  width: number;
  height: number;
  /** The page this item permanently lives on. */
  home: string;
  screen?: ScreenItem;
  element?: ElementItem;
};

export const screenKey = (screen: ScreenItem) =>
  `${screen.app.slug}.${screen.id}`;
export const elementKey = (element: ElementItem) =>
  `${element.app.slug}.${element.id}`;
/** Flows share screens, so a step needs the flow to say which tile it is. */
export const stepTile = (flow: FlowItem, screen: ScreenItem) =>
  `${flow.slug}/${screenKey(screen)}`;

export const flowToView = (flow: FlowItem): ViewerItem[] =>
  flow.steps.map((s) => ({ ...screenToView(s), tile: stepTile(flow, s) }));

export const screenToView = (screen: ScreenItem): ViewerItem => ({
  key: screenKey(screen),
  tile: screenKey(screen),
  app: screen.app,
  name: screen.name,
  full: fullSrc(screen.app.slug, screen.id),
  thumb: thumbSrc(screen.app.slug, screen.id),
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  home: `/apps/${screen.app.slug}`,
  screen,
});

export const elementToView = (element: ElementItem): ViewerItem => ({
  key: elementKey(element),
  tile: elementKey(element),
  app: element.app,
  name: element.name,
  full: elementSrc(element.app.slug, element.id),
  thumb: elementSrc(element.app.slug, element.id),
  width: element.width,
  height: element.height,
  home: `/apps/${element.app.slug}/elements`,
  element,
});

const PARAM = "view";
const CHANGED = "viewer-url";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}
const serverKey = () => null;

const urlFor = (key: string | null) =>
  window.location.pathname +
  (key ? `?${PARAM}=${encodeURIComponent(key)}` : "");

/**
 * The address is the state: a refresh or a shared link reopens the same screen,
 * and the phone's back gesture closes it instead of leaving the page.
 *
 * `fallback` is what a link opens into, before anything has been clicked.
 */
export function useViewer(fallback: ViewerItem[]) {
  const pathname = usePathname();
  // A page renders just before the address changes to it, so on that render the
  // query still belongs to the page being left. Reading it would open a viewer
  // here for one frame.
  const readKey = () =>
    window.location.pathname === pathname
      ? new URLSearchParams(window.location.search).get(PARAM)
      : null;
  const key = useSyncExternalStore(subscribe, readKey, serverKey);
  // What the arrows step through: the grid or the one flow that was clicked.
  const [list, setList] = useState<ViewerItem[] | null>(null);
  const pushed = useRef(false);

  const open = useCallback((items: ViewerItem[], itemKey: string) => {
    playOverlayOpen();
    setList(items);
    pushed.current = true;
    window.history.pushState(null, "", urlFor(itemKey));
    window.dispatchEvent(new Event(CHANGED));
  }, []);

  const step = useCallback((itemKey: string) => {
    window.history.replaceState(null, "", urlFor(itemKey));
    window.dispatchEvent(new Event(CHANGED));
  }, []);

  const close = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
      return;
    }
    // Opened from a link: there's nothing of ours behind it to go back to.
    window.history.replaceState(null, "", urlFor(null));
    window.dispatchEvent(new Event(CHANGED));
  }, []);

  const inList = key ? (list?.findIndex((i) => i.key === key) ?? -1) : -1;
  const items = inList >= 0 ? list! : fallback;
  const index = key
    ? inList >= 0
      ? inList
      : fallback.findIndex((i) => i.key === key)
    : -1;

  return { items, index, open, step, close };
}

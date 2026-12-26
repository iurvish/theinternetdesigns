"use client";

import { useMemo, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import { PillRail } from "@/features/posts/pill-rail";
import { useAppsSearch } from "./apps-search";
import { matchElements, matchFlows, matchScreens } from "./match";
import { ScreenViewer } from "./screen-viewer";
import {
  ElementGrid,
  FlowRow,
  MotionTile,
  SCREEN_GRID,
  ScreenGrid,
} from "./tiles";
import { slugify } from "./paths";
import type {
  AppSection,
  ElementItem,
  FlowItem,
  MotionItem,
  ScreenItem,
} from "./types";
import {
  elementKey,
  elementToView,
  flowToView,
  screenKey,
  screenToView,
  useViewer,
} from "./use-viewer";

export function NoMatches({ what }: { what: string }) {
  const { trimmed, setQuery } = useAppsSearch();
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-1.5 text-center">
      <p className="text-[0.9375rem] font-medium tracking-tight text-ink">
        No {what} match &ldquo;{trimmed}&rdquo;
      </p>
      <p className="text-[0.8125rem] tracking-tight text-ink-2">
        Try a screen type like login, or words you&rsquo;d see on the screen.
      </p>
      <button
        type="button"
        onClick={() => setQuery("")}
        className="mt-3 h-10 rounded-full bg-ink px-4 text-[0.8125rem] font-medium tracking-tight text-white transition-[background-color,scale] duration-150 ease-out hover:bg-[oklch(0.31_0.005_258)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink/35 active:scale-[0.97] motion-reduce:active:scale-100"
      >
        Clear search
      </button>
    </div>
  );
}

/** A flat grid of screens from any number of apps. */
export function ScreensView({ screens }: { screens: ScreenItem[] }) {
  const { trimmed } = useAppsSearch();
  const found = useMemo(
    () => matchScreens(screens, trimmed),
    [screens, trimmed],
  );
  const items = useMemo(() => found.map(screenToView), [found]);
  const viewer = useViewer(items);
  return (
    <>
      {found.length ? (
        <ScreenGrid
          screens={found}
          showApp
          eagerCount={5}
          onOpen={(s) => viewer.open(items, screenKey(s))}
        />
      ) : (
        <NoMatches what="screens" />
      )}
      <ScreenViewer viewer={viewer} />
    </>
  );
}

export function ElementsView({
  elements,
  showApp,
}: {
  elements: ElementItem[];
  showApp?: boolean;
}) {
  const { trimmed } = useAppsSearch();
  const found = useMemo(
    () => matchElements(elements, trimmed),
    [elements, trimmed],
  );
  const items = useMemo(() => found.map(elementToView), [found]);
  const viewer = useViewer(items);
  return (
    <>
      {found.length ? (
        <ElementGrid
          elements={found}
          showApp={showApp}
          eagerCount={6}
          onOpen={(e) => viewer.open(items, elementKey(e))}
        />
      ) : (
        <NoMatches what="UI elements" />
      )}
      <ScreenViewer viewer={viewer} />
    </>
  );
}

export function FlowsView({
  flows,
  motion = [],
  showApp,
}: {
  flows: FlowItem[];
  motion?: MotionItem[];
  showApp?: boolean;
}) {
  const { trimmed } = useAppsSearch();
  const found = useMemo(() => matchFlows(flows, trimmed), [flows, trimmed]);
  const all = useMemo(
    () => flows.flatMap(flowToView),
    [flows],
  );
  const viewer = useViewer(all);
  return (
    <>
      {found.length ? (
        <div className="flex flex-col gap-11">
          {found.map((flow, i) => (
            <FlowRow
              key={`${flow.app.slug}.${flow.slug}`}
              flow={flow}
              showApp={showApp}
              eager={i < 2}
              // The arrows stay inside the flow that was opened.
              onOpen={(s) =>
                viewer.open(flowToView(flow), screenKey(s))
              }
            />
          ))}
        </div>
      ) : (
        <NoMatches what="flows" />
      )}
      {motion.length && !trimmed ? (
        <section className="mt-14">
          <h2 className="mb-4 text-[0.9375rem] font-medium tracking-tight text-ink">
            Motion
          </h2>
          <div className={SCREEN_GRID}>
            {motion.map((clip) => (
              <MotionTile key={clip.id} clip={clip} />
            ))}
          </div>
        </section>
      ) : null}
      <ScreenViewer viewer={viewer} />
    </>
  );
}

/**
 * One app's screens, a feature at a time: what the feature does stays beside
 * its screens as they scroll.
 */
export function AppScreensView({
  sections,
  screens,
}: {
  sections: AppSection[];
  screens: ScreenItem[];
}) {
  const { trimmed } = useAppsSearch();
  const [active, setActive] = useState("all");
  const found = useMemo(
    () => matchScreens(screens, trimmed),
    [screens, trimmed],
  );
  const groups = useMemo(
    () =>
      sections
        .filter((s) => active === "all" || s.slug === active)
        .map((section) => ({
          section,
          screens: found.filter((s) => s.section === section.slug),
        }))
        .filter((g) => g.screens.length > 0),
    [sections, found, active],
  );
  const visible = useMemo(
    () => groups.flatMap((g) => g.screens.map(screenToView)),
    [groups],
  );
  // A link can point at any screen, whatever the chips are filtering.
  const all = useMemo(() => screens.map(screenToView), [screens]);
  const viewer = useViewer(all);

  return (
    <>
      <FilterRow>
        <PillRail
          categories={sections}
          active={active}
          onSelect={(slug) => {
            setActive(slug);
            window.scrollTo({ top: 0 });
          }}
        />
      </FilterRow>
      <div className="px-3.5 pb-16 pt-3">
        {groups.length ? (
          <div className="flex flex-col gap-14">
            {groups.map(({ section, screens: group }, i) => (
              <section
                key={section.slug}
                className="grid gap-x-8 gap-y-5 xl:grid-cols-[14rem_minmax(0,1fr)]"
              >
                <header className="max-w-[38rem] self-start xl:sticky xl:top-[8.5rem]">
                  <h2 className="text-[0.9375rem] font-medium tracking-tight text-balance text-ink">
                    {section.name}{" "}
                    <span className="font-normal tabular-nums text-ink-2">
                      {group.length}
                    </span>
                  </h2>
                  {section.what ? (
                    <p className="mt-1.5 text-[0.8125rem] leading-relaxed tracking-tight text-pretty text-ink-2">
                      {section.what}
                    </p>
                  ) : null}
                </header>
                <ScreenGrid
                  screens={group}
                  eagerCount={i === 0 ? 5 : 0}
                  className="xl:grid-cols-4 2xl:grid-cols-5"
                  onOpen={(s) => viewer.open(visible, screenKey(s))}
                />
              </section>
            ))}
          </div>
        ) : (
          <NoMatches what="screens" />
        )}
      </div>
      <ScreenViewer viewer={viewer} />
    </>
  );
}

/** Element types as chips, for one app. */
export function AppElementsView({ elements }: { elements: ElementItem[] }) {
  const [active, setActive] = useState("all");
  const types = useMemo(
    () =>
      [...new Set(elements.map((e) => e.type))].map((name) => ({
        slug: slugify(name),
        name,
      })),
    [elements],
  );
  const shown = useMemo(
    () =>
      active === "all"
        ? elements
        : elements.filter((e) => slugify(e.type) === active),
    [elements, active],
  );
  return (
    <>
      <FilterRow>
        <PillRail
          categories={types}
          active={active}
          onSelect={(slug) => {
            setActive(slug);
            window.scrollTo({ top: 0 });
          }}
        />
      </FilterRow>
      <div className="px-3.5 pb-16 pt-3">
        <ElementsView elements={shown} />
      </div>
    </>
  );
}

/** Sits under the sticky tab bar and sticks with it. */
export function FilterRow({ children }: { children: ReactNode }) {
  return (
    <div className="sticky top-16 z-20 bg-canvas px-3.5 pb-3.5 pt-1">
      {children}
    </div>
  );
}

const SearchResults = dynamic(
  () => import("./search-results").then((m) => m.SearchResults),
  {
    ssr: false,
    loading: () => (
      <div className={cn(SCREEN_GRID, "pt-2")} aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <div
            key={i}
            className="aspect-[9/20] animate-pulse rounded-[1.125rem] bg-skel motion-reduce:animate-none"
          />
        ))}
      </div>
    ),
  },
);

/** The apps page, until you search: then results from the whole library. */
export function OverviewSwitch({ children }: { children: ReactNode }) {
  const { trimmed } = useAppsSearch();
  return trimmed ? <SearchResults query={trimmed} /> : children;
}

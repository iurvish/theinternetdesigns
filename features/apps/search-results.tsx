"use client";

import { useMemo, type ReactNode } from "react";
import { allElements, allFlows, allScreens, listApps } from "./catalog";
import { matchApps, matchElements, matchFlows, matchScreens } from "./match";
import { ScreenViewer } from "./screen-viewer";
import { AppCard, ElementGrid, FlowRow, ScreenGrid } from "./tiles";
import {
  elementKey,
  elementToView,
  flowToView,
  screenKey,
  screenToView,
  useViewer,
} from "./use-viewer";
import { NoMatches } from "./views";

const MAX_SCREENS = 30;
const MAX_FLOWS = 4;
const MAX_ELEMENTS = 9;

/**
 * Loaded the first time someone searches from the apps page, because it's the
 * one place the browser needs the whole library.
 */
export function SearchResults({ query }: { query: string }) {
  const library = useMemo(
    () => ({
      apps: listApps(),
      screens: allScreens(),
      flows: allFlows(),
      elements: allElements(),
    }),
    [],
  );
  const apps = matchApps(library.apps, query);
  const screens = matchScreens(library.screens, query);
  const flows = matchFlows(library.flows, query);
  const elements = matchElements(library.elements, query);

  const screenViews = screens.map(screenToView);
  const elementViews = elements.map(elementToView);
  const viewer = useViewer(screenViews);

  if (!apps.length && !screens.length && !flows.length && !elements.length) {
    return <NoMatches what="screens" />;
  }

  return (
    <div className="flex flex-col gap-14">
      {apps.length ? (
        <Group title="Apps" count={apps.length}>
          <div className="grid gap-x-5 gap-y-9 xl:grid-cols-2">
            {apps.map((app) => (
              <AppCard key={app.slug} app={app} eager />
            ))}
          </div>
        </Group>
      ) : null}
      {screens.length ? (
        <Group title="Screens" count={screens.length} shown={MAX_SCREENS}>
          <ScreenGrid
            screens={screens.slice(0, MAX_SCREENS)}
            showApp
            eagerCount={5}
            onOpen={(s) => viewer.open(screenViews, screenKey(s))}
          />
        </Group>
      ) : null}
      {elements.length ? (
        <Group title="UI elements" count={elements.length} shown={MAX_ELEMENTS}>
          <ElementGrid
            elements={elements.slice(0, MAX_ELEMENTS)}
            showApp
            onOpen={(e) => viewer.open(elementViews, elementKey(e))}
          />
        </Group>
      ) : null}
      {flows.length ? (
        <Group title="Flows" count={flows.length} shown={MAX_FLOWS}>
          <div className="flex flex-col gap-11">
            {flows.slice(0, MAX_FLOWS).map((flow) => (
              <FlowRow
                key={`${flow.app.slug}.${flow.slug}`}
                flow={flow}
                showApp
                onOpen={(s) =>
                  viewer.open(flowToView(flow), screenKey(s))
                }
              />
            ))}
          </div>
        </Group>
      ) : null}
      <ScreenViewer viewer={viewer} />
    </div>
  );
}

function Group({
  title,
  count,
  shown = Infinity,
  children,
}: {
  title: string;
  count: number;
  shown?: number;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-4 text-[0.9375rem] font-medium tracking-tight text-ink">
        {title}{" "}
        <span className="font-normal tabular-nums text-ink-2">
          {count > shown ? `${shown} of ${count}` : count}
        </span>
      </h2>
      {children}
    </section>
  );
}

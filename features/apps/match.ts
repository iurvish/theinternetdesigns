import type { ElementItem, FlowItem, ScreenItem } from "./types";

/** Every word has to appear somewhere, in any order. */
function hits(haystack: string, query: string): boolean {
  const text = haystack.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/** Filters to matches, with the ones that match by name first. */
function rank<T>(
  items: T[],
  query: string,
  name: (item: T) => string,
  rest: (item: T) => string,
): T[] {
  if (!query) return items;
  const named: T[] = [];
  const other: T[] = [];
  for (const item of items) {
    if (hits(name(item), query)) named.push(item);
    else if (hits(`${name(item)} ${rest(item)}`, query)) other.push(item);
  }
  return [...named, ...other];
}

export const matchScreens = (items: ScreenItem[], query: string) =>
  rank(
    items,
    query,
    (s) => `${s.name} ${s.pattern}`,
    (s) =>
      `${s.app.name} ${s.sectionName} ${s.state} ${s.theme} ${s.elements.join(" ")} ${s.text}`,
  );

export const matchFlows = (items: FlowItem[], query: string) =>
  rank(
    items,
    query,
    (f) => f.name,
    (f) => `${f.app.name} ${f.steps.map((s) => s.name).join(" ")}`,
  );

export const matchElements = (items: ElementItem[], query: string) =>
  rank(
    items,
    query,
    (e) => `${e.name} ${e.type}`,
    (e) => `${e.app.name} ${e.source}`,
  );

export const matchApps = <T extends { name: string; tagline: string; category: string }>(
  items: T[],
  query: string,
) => rank(items, query, (a) => a.name, (a) => `${a.tagline} ${a.category}`);

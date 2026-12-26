/** What `scripts/import-app-library.mjs` writes to `features/apps/data`. */
export type AppScreen = {
  id: string;
  name: string;
  /** Slug of the feature it belongs to. */
  section: string;
  /** Kind of screen: "Login", "Picker", "Paywall"… */
  pattern: string;
  state: string;
  theme: string;
  elements: string[];
  /** Words visible on the screen, for search. */
  text: string;
};

export type AppSection = {
  slug: string;
  name: string;
  /** What the feature does. */
  what: string | null;
};

export type AppElement = {
  id: string;
  name: string;
  type: string;
  /** Name of the screen it was cut from. */
  source: string;
  width: number;
  height: number;
};

export type AppData = {
  slug: string;
  platform: string;
  version: string;
  captured: string | null;
  sections: AppSection[];
  screens: AppScreen[];
  highlights: string[];
  flows: { slug: string; name: string; steps: string[] }[];
  elements: AppElement[];
  motion: string[];
};

/** Enough of an app to label and link anything that came from it. */
export type AppRef = { slug: string; name: string };

export type ScreenItem = AppScreen & {
  app: AppRef;
  sectionName: string;
};
export type ElementItem = AppElement & { app: AppRef };
export type FlowItem = {
  slug: string;
  name: string;
  app: AppRef;
  steps: ScreenItem[];
};
export type MotionItem = { id: string; name: string; app: AppRef };

export type AppSummary = AppRef & {
  tagline: string;
  category: string;
  storeUrl: string;
  platform: string;
  version: string;
  captured: string | null;
  counts: { screens: number; flows: number; elements: number };
  highlights: ScreenItem[];
};

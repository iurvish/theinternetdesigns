/** Chips for the Websites surface. Separate from the design categories. */
export const WEBSITE_CATEGORIES = [
  { slug: "ai", name: "AI" },
  { slug: "developer-tools", name: "Developer tools" },
  { slug: "productivity", name: "Productivity" },
  { slug: "marketing-sales", name: "Marketing & sales" },
  { slug: "fintech", name: "Fintech" },
  { slug: "design", name: "Design tools" },
  { slug: "studios", name: "Studios & agencies" },
  { slug: "brands", name: "Brands & products" },
] as const;

export type WebsiteCategory = (typeof WEBSITE_CATEGORIES)[number]["slug"];

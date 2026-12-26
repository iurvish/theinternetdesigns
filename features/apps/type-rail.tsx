"use client";

import { usePathname } from "next/navigation";
import { PillRail, type PillItem } from "@/features/posts/pill-rail";
import { FilterRow } from "./views";

/** Type chips that are pages. In a layout, so the rail keeps its scroll. */
export function TypeRail({ base, types }: { base: string; types: PillItem[] }) {
  const active = usePathname().slice(base.length + 1) || "all";
  return (
    <FilterRow>
      <PillRail
        categories={types}
        active={active}
        hrefFor={(slug) => (slug === "all" ? base : `${base}/${slug}`)}
      />
    </FilterRow>
  );
}

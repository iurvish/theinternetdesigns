import type { ReactNode } from "react";
import { elementTypes } from "@/features/apps/catalog";
import { TypeRail } from "@/features/apps/type-rail";

export default function ElementsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <TypeRail
        base="/apps/elements"
        types={elementTypes().map(({ slug, name }) => ({ slug, name }))}
      />
      <div className="px-3.5 pb-16 pt-3">{children}</div>
    </>
  );
}

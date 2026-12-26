import type { ReactNode } from "react";
import { screenTypes } from "@/features/apps/catalog";
import { TypeRail } from "@/features/apps/type-rail";

export default function ScreensLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <TypeRail
        base="/apps/screens"
        types={screenTypes().map(({ slug, name }) => ({ slug, name }))}
      />
      <div className="px-3.5 pb-16 pt-3">{children}</div>
    </>
  );
}

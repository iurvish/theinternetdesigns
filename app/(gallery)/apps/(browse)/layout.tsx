import type { ReactNode } from "react";
import { Tabs } from "@/features/apps/tabs";

export default function BrowseLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <h1 className="sr-only">App Screens</h1>
      <div className="sticky top-0 z-30 flex h-16 shrink-0 items-center bg-canvas px-3.5">
        <Tabs
          id="apps-browse-tabs"
          label="App library"
          tabs={[
            { href: "/apps", name: "Apps", exact: true },
            { href: "/apps/screens", name: "Screens" },
            { href: "/apps/flows", name: "Flows" },
            { href: "/apps/elements", name: "UI elements" },
          ]}
        />
      </div>
      {children}
    </>
  );
}

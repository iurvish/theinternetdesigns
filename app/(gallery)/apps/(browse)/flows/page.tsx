import type { Metadata } from "next";
import { allFlows } from "@/features/apps/catalog";
import { FlowsView } from "@/features/apps/views";

export const metadata: Metadata = { title: "App flows" };

export default function FlowsPage() {
  return (
    <div className="px-3.5 pb-16 pt-3">
      <FlowsView flows={allFlows()} showApp />
    </div>
  );
}

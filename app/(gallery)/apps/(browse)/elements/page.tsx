import type { Metadata } from "next";
import { allElements } from "@/features/apps/catalog";
import { ElementsView } from "@/features/apps/views";

export const metadata: Metadata = { title: "App UI elements" };

export default function ElementsPage() {
  return <ElementsView elements={allElements()} showApp />;
}

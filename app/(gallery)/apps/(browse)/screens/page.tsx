import type { Metadata } from "next";
import { allScreens } from "@/features/apps/catalog";
import { ScreensView } from "@/features/apps/views";

export const metadata: Metadata = { title: "App screens" };

export default function ScreensPage() {
  return <ScreensView screens={allScreens()} />;
}

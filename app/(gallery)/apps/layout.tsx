import type { Metadata } from "next";
import { AppsShell } from "@/features/apps/apps-shell";

export const metadata: Metadata = {
  title: "Mobile app screens and flows",
  description:
    "Real mobile app screens, flows and UI elements to learn from, captured screen by screen.",
};

export default function AppsLayout({ children }: LayoutProps<"/apps">) {
  return <AppsShell>{children}</AppsShell>;
}

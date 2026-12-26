import { notFound } from "next/navigation";
import { getApp } from "@/features/apps/catalog";
import { AppScreensView } from "@/features/apps/views";

export default async function AppPage({ params }: PageProps<"/apps/[app]">) {
  const app = getApp((await params).app);
  if (!app) notFound();
  return <AppScreensView sections={app.sections} screens={app.screens} />;
}

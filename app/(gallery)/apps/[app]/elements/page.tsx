import { notFound } from "next/navigation";
import { getApp } from "@/features/apps/catalog";
import { AppElementsView } from "@/features/apps/views";

export default async function AppElementsPage({
  params,
}: PageProps<"/apps/[app]/elements">) {
  const app = getApp((await params).app);
  if (!app) notFound();
  return <AppElementsView elements={app.elements} />;
}

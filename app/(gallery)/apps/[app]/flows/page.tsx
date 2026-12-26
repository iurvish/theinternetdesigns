import { notFound } from "next/navigation";
import { getApp } from "@/features/apps/catalog";
import { FlowsView } from "@/features/apps/views";

export default async function AppFlowsPage({
  params,
}: PageProps<"/apps/[app]/flows">) {
  const app = getApp((await params).app);
  if (!app) notFound();
  return (
    <div className="px-3.5 pb-16 pt-3">
      <FlowsView flows={app.flows} motion={app.motion} />
    </div>
  );
}

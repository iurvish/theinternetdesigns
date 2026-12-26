import { listApps } from "@/features/apps/catalog";
import { AppCard } from "@/features/apps/tiles";
import { OverviewSwitch } from "@/features/apps/views";

export default function AppsPage() {
  return (
    <div className="px-3.5 pb-16 pt-1">
      <OverviewSwitch>
        <div className="grid gap-x-5 gap-y-9 xl:grid-cols-2">
          {listApps().map((app, i) => (
            <AppCard key={app.slug} app={app} eager={i < 2} />
          ))}
        </div>
      </OverviewSwitch>
    </div>
  );
}

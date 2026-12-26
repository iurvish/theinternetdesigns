import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ChevronLeft } from "lucide-react";
import { APP_SLUGS, getApp } from "@/features/apps/catalog";
import { AppIcon } from "@/features/apps/app-icon";
import { FOCUS, RAISED } from "@/features/apps/styles";
import { Tabs } from "@/features/apps/tabs";
import { cn } from "@/lib/utils";

type Props = LayoutProps<"/apps/[app]">;

export const dynamicParams = false;
export const generateStaticParams = () => APP_SLUGS.map((app) => ({ app }));

export async function generateMetadata({
  params,
}: Pick<Props, "params">): Promise<Metadata> {
  const app = getApp((await params).app)?.summary;
  if (!app) return {};
  return {
    title: `${app.name} ${app.platform} app screens`,
    description: `${app.counts.screens} screens, ${app.counts.flows} flows and ${app.counts.elements} UI elements from ${app.name} for ${app.platform}.`,
  };
}

const monthYear = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export default async function AppLayout({ children, params }: Props) {
  const app = getApp((await params).app)?.summary;
  if (!app) notFound();
  const base = `/apps/${app.slug}`;

  return (
    <>
      <header className="px-3.5 pb-3 pt-3 sm:pt-5">
        <Link
          href="/apps"
          className={cn(
            "relative -ml-1 inline-flex items-center gap-0.5 rounded-md pr-1 text-[0.8125rem] tracking-tight text-ink-2",
            "transition-colors duration-150 ease-out before:absolute before:-inset-y-2.5 before:inset-x-0 hover:text-ink",
            FOCUS,
          )}
        >
          <ChevronLeft className="size-4" strokeWidth={1.8} aria-hidden />
          All apps
        </Link>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-4">
          <AppIcon slug={app.slug} className="size-16 rounded-2xl sm:size-[4.5rem]" />
          <div className="min-w-0 flex-1 basis-56">
            <h1 className="text-2xl font-medium tracking-tight text-ink">
              {app.name}
            </h1>
            <p className="mt-0.5 text-sm tracking-tight text-pretty text-ink-2">
              {app.tagline}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <p className="text-[0.8125rem] leading-snug tracking-tight text-ink-2 sm:text-right">
              {app.platform} {app.version}
              {app.captured ? (
                <>
                  <br />
                  {monthYear(app.captured)}
                </>
              ) : null}
            </p>
            <a
              href={app.storeUrl}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "flex h-10 items-center gap-1 rounded-full pl-4 pr-3 text-[0.8125rem] font-medium tracking-tight text-ink",
                RAISED,
                "transition-[border-color,scale] duration-150 ease-out hover:border-ink-4/50 active:scale-[0.97] motion-reduce:active:scale-100",
                FOCUS,
              )}
            >
              Google Play
              <ArrowUpRight className="size-4 text-ink-2" strokeWidth={1.8} aria-hidden />
            </a>
          </div>
        </div>
      </header>
      <div className="sticky top-0 z-30 flex h-16 shrink-0 items-center bg-canvas px-3.5">
        <Tabs
          id="app-tabs"
          label={app.name}
          tabs={[
            { href: base, name: "Screens", count: app.counts.screens, exact: true },
            { href: `${base}/flows`, name: "Flows", count: app.counts.flows },
            {
              href: `${base}/elements`,
              name: "UI elements",
              count: app.counts.elements,
            },
          ]}
        />
      </div>
      {children}
    </>
  );
}

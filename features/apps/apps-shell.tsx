"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";
import { MotionConfig } from "motion/react";
import {
  SidebarCloseButton,
  SidebarContent,
  SidebarDrawer,
  SidebarRail,
} from "@/components/layout/app-sidebar";
import { SITE_NAME } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import { AppsSearchField, AppsSearchProvider } from "./apps-search";
import { FOCUS } from "./styles";

/** Same frame as the feed, so moving between the two only changes the column. */
export function AppsShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <AppsSearchProvider>
        <div className="flex min-h-dvh w-full bg-canvas">
          <SidebarRail>
            <SidebarContent
              activeSurface="apps"
              activeCategory="all"
              searchRow={<AppsSearchField size="sm" />}
            />
          </SidebarRail>

          <SidebarDrawer open={menuOpen} onClose={() => setMenuOpen(false)}>
            <SidebarContent
              activeSurface="apps"
              activeCategory="all"
              sheet
              markerId="sidebar-nav-marker-drawer"
              onNavigate={() => setMenuOpen(false)}
              headerTrailing={
                <SidebarCloseButton onClick={() => setMenuOpen(false)} />
              }
            />
          </SidebarDrawer>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-14 shrink-0 items-center gap-2.5 px-3.5 lg:hidden">
              <Link
                href="/"
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-2.5 rounded-md",
                  FOCUS,
                )}
              >
                <Image
                  src="/favicon-96x96.png"
                  alt=""
                  width={28}
                  height={28}
                  className="size-7 shrink-0 rounded-md object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.06)]"
                />
                <span className="truncate text-sm font-medium tracking-tight text-ink">
                  {SITE_NAME}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
                className={cn(
                  "-mr-1 flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-2",
                  "transition-[background-color,color,transform] duration-150 ease-out",
                  "hover:bg-chip hover:text-ink active:scale-[0.96] motion-reduce:active:scale-100",
                  FOCUS,
                )}
              >
                <Menu className="size-[1.25rem]" strokeWidth={1.8} />
              </button>
            </div>
            {/* In the page rather than the drawer: a search you type into a
                full-screen menu hides its own results. */}
            <div className="flex px-3.5 pb-1 lg:hidden">
              <AppsSearchField size="lg" />
            </div>
            {children}
          </div>
        </div>
      </AppsSearchProvider>
    </MotionConfig>
  );
}

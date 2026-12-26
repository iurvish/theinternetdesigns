"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTravel } from "@/lib/use-travel";
import { cn } from "@/lib/utils";
import { FOCUS, RAISED } from "./styles";

const THUMB_SPRING = { type: "spring", duration: 0.34, bounce: 0.12 } as const;

/**
 * Tabs are pages, so each has its own address. This lives in a layout and
 * outlasts the page under it, which is what lets the thumb travel.
 */
export function Tabs({
  id,
  label,
  tabs,
}: {
  /** Unique per tab bar, or the thumb would fly between two of them. */
  id: string;
  label: string;
  tabs: { href: string; name: string; count?: number; exact?: boolean }[];
}) {
  const pathname = usePathname();
  return (
    // Bleeds to the screen edge on phones, where the row can be wider than it.
    <nav
      aria-label={label}
      className="-mx-3.5 flex overflow-x-auto px-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div
        data-travel-root
        className="flex shrink-0 rounded-full bg-field p-1"
      >
        {tabs.map(({ href, name, count, exact }) => {
          const active = exact
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[0.8125rem] font-medium tracking-tight",
                "transition-colors duration-150 ease-out",
                // A 40px target from a 32px row.
                "before:absolute before:-inset-y-1 before:inset-x-0",
                FOCUS,
                active ? "text-ink" : "text-ink-2 hover:text-ink",
              )}
            >
              {active ? (
                <Thumb id={id} />
              ) : null}
              <span className="relative">{name}</span>
              {count !== undefined ? (
                <span className="relative tabular-nums text-ink-2">
                  {count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function Thumb({ id }: { id: string }) {
  const ref = useTravel<HTMLSpanElement>(id, THUMB_SPRING);
  return (
    <span
      ref={ref}
      className={cn("absolute inset-0 rounded-full", RAISED)}
      aria-hidden
    />
  );
}

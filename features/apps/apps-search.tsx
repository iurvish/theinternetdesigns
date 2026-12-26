"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FOCUS, RAISED } from "./styles";

const BROWSE = new Set(["", "screens", "flows", "elements"]);

/**
 * What a search covers: one app while you're in it, the whole library
 * otherwise. The query is stored with its scope, so it survives switching tabs
 * and is gone, without an effect to clear it, once you go somewhere else.
 */
function scopeOf(pathname: string): string {
  const [, , segment = ""] = pathname.split("/");
  return BROWSE.has(segment) ? "all" : segment;
}

const SearchContext = createContext<{
  query: string;
  setQuery: (next: string) => void;
}>({ query: "", setQuery: () => {} });

export function AppsSearchProvider({ children }: { children: ReactNode }) {
  const scope = scopeOf(usePathname());
  const [state, setState] = useState({ scope, query: "" });
  const query = state.scope === scope ? state.query : "";
  const setQuery = useCallback(
    (next: string) => setState({ scope, query: next }),
    [scope],
  );
  const value = useMemo(() => ({ query, setQuery }), [query, setQuery]);
  return (
    <SearchContext.Provider value={value}>{children}</SearchContext.Provider>
  );
}

export function useAppsSearch() {
  const { query, setQuery } = useContext(SearchContext);
  return { query, setQuery, trimmed: query.trim() };
}

export function AppsSearchField({ size }: { size: "sm" | "lg" }) {
  const { query, setQuery } = useAppsSearch();
  const inputRef = useRef<HTMLInputElement>(null);
  const lg = size === "lg";

  // Two of these are mounted (rail and phone header) and CSS shows one, so the
  // shortcut goes to whichever is on screen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const input = inputRef.current;
      if (!input || input.offsetParent === null) return;
      if (document.querySelector("[data-screen-viewer]")) return;
      const target = e.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      const cmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      const slash = e.key === "/" && !e.metaKey && !e.ctrlKey && !typing;
      if (!cmdK && !slash) return;
      e.preventDefault();
      input.focus();
      input.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <label
      className={cn(
        "group flex min-w-0 flex-1 cursor-text items-center gap-2 rounded-[0.875rem]",
        lg ? "h-12 pl-3.5 pr-2" : "h-9 pl-2.5 pr-1.5",
        RAISED,
        "transition-[border-color] duration-150 ease-out focus-within:border-ink-4/60",
      )}
    >
      <Search
        className={cn(
          "shrink-0 text-ink-4 transition-colors duration-150 ease-out group-focus-within:text-ink",
          lg ? "size-[1.125rem]" : "size-[0.9375rem]",
        )}
        strokeWidth={1.8}
        aria-hidden
      />
      <input
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          if (query) setQuery("");
          else e.currentTarget.blur();
        }}
        aria-label="Search app screens"
        placeholder="Search screens"
        spellCheck={false}
        autoComplete="off"
        className={cn(
          "min-w-0 flex-1 bg-transparent tracking-tight text-ink outline-none placeholder:text-ink-3",
          // 16px on phones, or iOS zooms the page when the field is focused.
          lg ? "text-base" : "text-[0.8125rem]",
        )}
      />
      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className={cn(
            "flex shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-chip hover:text-ink",
            lg ? "size-9" : "size-6",
            FOCUS,
          )}
        >
          <X className={lg ? "size-4" : "size-3.5"} strokeWidth={2} />
        </button>
      ) : null}
    </label>
  );
}

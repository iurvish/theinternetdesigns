import { Suspense } from "react";
import { ExploreFeedFallback } from "@/features/posts/explore-feed";

/**
 * The feed and the app library share this layout so that moving between them
 * never blanks the page. The Suspense boundary has to be here and not in the
 * feed's page: one that arrives with the page shows its skeleton on every
 * visit, sidebar and all, while one that's already on screen keeps the old
 * page up until the new one is ready. The skeleton is left for first loads.
 *
 * Outside `(public)` because that group is force-dynamic, and the app library
 * is static.
 */
export default function GalleryLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<ExploreFeedFallback />}>{children}</Suspense>
    </main>
  );
}

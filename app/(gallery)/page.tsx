import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { getRecentPosts } from "@/features/posts/queries";
import type { FeedSurface, PostListItem } from "@/features/posts/queries";
import { ExploreFeed } from "@/features/posts/explore-feed";
import { PUBLIC_CATEGORY_NAV } from "@/features/posts/public-categories";
import { SetupRequired } from "@/components/setup-required";

/**
 * Await the first feed page on the server and pass resolved posts into the
 * client explorer. Streaming a Promise into a client Suspense boundary was
 * re-showing GridSkeleton on hydration / RSC refresh even after posts had
 * already painted — awaiting here restores the pre-regression behaviour.
 */
export default async function HomePage({ searchParams }: PageProps<"/">) {
  const surface: FeedSurface =
    (await searchParams).surface === "websites" ? "websites" : "designs";

  let initialPosts: PostListItem[] = [];
  let error: string | null = null;
  try {
    initialPosts = (await getRecentPosts({ limit: 24, surface })) ?? [];
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
    // Posts come from memory, so the database is only worth asking once they
    // fail: is it unreachable, or is something else wrong? Asking first cost
    // every visit a round trip.
    try {
      await db.select({ slug: categories.slug }).from(categories).limit(1);
    } catch (dbErr) {
      return (
        <div className="w-full p-4">
          <SetupRequired
            detail={dbErr instanceof Error ? dbErr.message : String(dbErr)}
          />
        </div>
      );
    }
  }

  return (
    <ExploreFeed
      key={surface}
      categories={PUBLIC_CATEGORY_NAV}
      initialPosts={initialPosts}
      initialSurface={surface}
      error={error}
    />
  );
}

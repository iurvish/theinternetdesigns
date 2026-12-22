/**
 * Host without `www.`, for display. Falls back to the raw string so a
 * malformed URL still renders something rather than blanking the card.
 */
export function siteHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  }
}

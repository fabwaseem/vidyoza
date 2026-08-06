/**
 * The workbench route carries its subject in the query string, so a download
 * in progress can be linked, bookmarked and — the reason this exists — returned
 * to after the sign-in gate bounces the browser through an external origin.
 */
export const DOWNLOAD_PATH = "/download";

export function downloadHref(url: string): string {
  return `${DOWNLOAD_PATH}?url=${encodeURIComponent(url)}`;
}

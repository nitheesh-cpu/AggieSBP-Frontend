/**
 * IndexNow: tells Bing (and the other engines that share IndexNow, such as
 * Yandex, Seznam and Naver) which pages changed, so they recrawl them soon
 * instead of on their own schedule. ChatGPT search and Copilot answer from
 * Bing's index (D-057).
 *
 * The key is public by design: engines check ownership by fetching
 * `/{key}.txt` (public/), which must contain exactly the key. Changing it
 * means renaming that file in the same commit.
 *
 * Only pages the backend reports as changed are sent (through
 * /api/revalidate), never the whole site: the protocol asks for changed URLs
 * only, and each submission counts against the crawl quota.
 *
 * Kept free of Next and `@/` imports so `node --test` can load it.
 */

export const INDEXNOW_KEY = "5e8161e1045dde30f8db9f62bb252c5a";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
/** Protocol limit per POST. The revalidate route sends at most 200 paths. */
export const MAX_URLS = 10_000;

const PROFESSOR = /^\/professor\/(.+?)(\/reviews)?\/?$/;
const COURSE = /^\/course\/([^/]+)\/?$/;

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Canonical page URLs for the paths the backend sends (`/course/<code>`,
 * `/professor/<id>`, `/professor/<id>/reviews`), in the form the site links
 * and lists in its sitemap. A course adds its department page, which shows
 * the course's GPA. Anything else is dropped.
 */
export function indexNowUrls(paths: readonly string[], siteUrl: string): string[] {
  const out = new Set<string>();
  for (const path of paths) {
    const professor = PROFESSOR.exec(path);
    if (professor) {
      // Same encoding as professorCanonicalPath (seo-metadata.ts): "=" stays readable.
      const id = encodeURIComponent(safeDecode(professor[1])).replace(/%3D/gi, "=");
      out.add(`${siteUrl}/professor/${id}${professor[2] ?? ""}`);
      continue;
    }
    const course = COURSE.exec(path);
    if (course) {
      const code = safeDecode(course[1]).replace(/\s+/g, "").toUpperCase();
      if (!/^[A-Z]+\d+[A-Z]?$/.test(code)) continue;
      out.add(`${siteUrl}/course/${code}`);
      out.add(`${siteUrl}/departments/${code.match(/^[A-Z]+/)![0]}`);
    }
  }
  return [...out].slice(0, MAX_URLS);
}

export type IndexNowResult = "submitted" | "skipped" | "failed";

/**
 * POSTs the URLs to IndexNow. "skipped" with nothing to send or off the
 * production host (a local or preview build must not submit someone else's
 * URLs, and IndexNow would answer 422). 200 and 202 (key check pending) are
 * success. Never throws: a failed ping must not fail the revalidation.
 */
export async function submitIndexNow(
  urls: readonly string[],
  siteUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<IndexNowResult> {
  if (urls.length === 0) return "skipped";
  const host = new URL(siteUrl).host;
  if (host !== "aggiesbp.com") return "skipped";
  try {
    const response = await fetchImpl(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: `${siteUrl}/${INDEXNOW_KEY}.txt`,
        urlList: urls,
      }),
      signal: AbortSignal.timeout(5_000),
    });
    return response.status === 200 || response.status === 202 ? "submitted" : "failed";
  } catch {
    return "failed";
  }
}

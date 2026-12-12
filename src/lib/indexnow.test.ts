// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { INDEXNOW_ENDPOINT, INDEXNOW_KEY, indexNowUrls, submitIndexNow } from "./indexnow.ts";

const SITE = "https://aggiesbp.com";

test("the key file in public/ holds exactly the key", () => {
  const file = new URL(`../../public/${INDEXNOW_KEY}.txt`, import.meta.url);
  assert.equal(readFileSync(file, "utf8"), INDEXNOW_KEY);
  assert.match(INDEXNOW_KEY, /^[A-Za-z0-9-]{8,128}$/);
});

test("courses map to their canonical page and department page", () => {
  assert.deepEqual(indexNowUrls(["/course/csce121", "/course/CSCE121/"], SITE), [
    "https://aggiesbp.com/course/CSCE121",
    "https://aggiesbp.com/departments/CSCE",
  ]);
});

test("raw professor ids are sent percent-encoded, with = kept, reviews page kept", () => {
  assert.deepEqual(indexNowUrls(["/professor/VGVh/Y2hl+ci0=", "/professor/VGVh/Y2hl+ci0=/reviews"], SITE), [
    "https://aggiesbp.com/professor/VGVh%2FY2hl%2Bci0=",
    "https://aggiesbp.com/professor/VGVh%2FY2hl%2Bci0=/reviews",
  ]);
});

test("other paths and odd course codes are dropped", () => {
  assert.deepEqual(indexNowUrls(["/browse", "/admin", "/course/not a code!"], SITE), []);
});

function fakeFetch(status: number, calls: Array<{ url: string; body: unknown }>) {
  return (async (url: string, init: RequestInit) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    return new Response(null, { status });
  }) as unknown as typeof fetch;
}

test("submits host, key, key location and URLs; 200 and 202 count as success", async () => {
  const calls: Array<{ url: string; body: unknown }> = [];
  assert.equal(await submitIndexNow(["https://aggiesbp.com/course/MATH151"], SITE, fakeFetch(200, calls)), "submitted");
  assert.equal(await submitIndexNow(["https://aggiesbp.com/course/MATH151"], SITE, fakeFetch(202, calls)), "submitted");
  assert.equal(calls[0].url, INDEXNOW_ENDPOINT);
  assert.deepEqual(calls[0].body, {
    host: "aggiesbp.com",
    key: INDEXNOW_KEY,
    keyLocation: `https://aggiesbp.com/${INDEXNOW_KEY}.txt`,
    urlList: ["https://aggiesbp.com/course/MATH151"],
  });
});

test("an error status or a network failure is 'failed', never a throw", async () => {
  assert.equal(await submitIndexNow(["https://aggiesbp.com/x"], SITE, fakeFetch(429, [])), "failed");
  const broken = (async () => {
    throw new Error("offline");
  }) as unknown as typeof fetch;
  assert.equal(await submitIndexNow(["https://aggiesbp.com/x"], SITE, broken), "failed");
});

test("skips with no URLs or off the production host", async () => {
  const calls: Array<{ url: string; body: unknown }> = [];
  assert.equal(await submitIndexNow([], SITE, fakeFetch(200, calls)), "skipped");
  assert.equal(await submitIndexNow(["http://localhost:3000/course/A1"], "http://localhost:3000", fakeFetch(200, calls)), "skipped");
  assert.equal(calls.length, 0);
});

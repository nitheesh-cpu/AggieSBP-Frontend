// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { getSyllabusUrl } from "./syllabus.ts";

test("getSyllabusUrl prefers HTTPS tamu.simplesyllabus.com URLs", () => {
  const direct = "https://tamu.simplesyllabus.com/en-US/doc/abc123";
  assert.equal(
    getSyllabusUrl({
      syllabusUrl: direct,
      crn: "12345",
      termCode: "202631",
    }),
    direct,
  );
  assert.equal(
    getSyllabusUrl({
      syllabusUrl: `  ${direct}  `,
    }),
    direct,
  );
});

test("getSyllabusUrl rejects non-HTTPS or non-SimpleSyllabus URLs and falls back to CRN/termCode", () => {
  const expected =
    "https://tamu.simplesyllabus.com/ui/syllabus-redirect?type=html&attribute[4]=12345.202631";

  for (const stale of [
    "https://compass-ssb.tamu.edu/pls/PROD/bwykssyl.p_display_syllabus?term_in=202631&crn_in=12345",
    "http://tamu.simplesyllabus.com/en-US/doc/abc123",
    "https://evil.example/tamu.simplesyllabus.com",
    "not a url",
    "",
  ]) {
    assert.equal(
      getSyllabusUrl({
        syllabusUrl: stale,
        crn: "12345",
        termCode: "202631",
      }),
      expected,
      stale,
    );
  }
});

test("getSyllabusUrl builds redirect URL for valid 5-digit CRN and 5-6 digit termCode", () => {
  assert.equal(
    getSyllabusUrl({ crn: "54321", termCode: "202631" }),
    "https://tamu.simplesyllabus.com/ui/syllabus-redirect?type=html&attribute[4]=54321.202631",
  );
  assert.equal(
    getSyllabusUrl({ crn: " 54321 ", termCode: " 20261 " }),
    "https://tamu.simplesyllabus.com/ui/syllabus-redirect?type=html&attribute[4]=54321.20261",
  );
});

test("getSyllabusUrl returns null when URL is invalid and CRN/termCode are missing or malformed", () => {
  assert.equal(getSyllabusUrl({}), null);
  assert.equal(getSyllabusUrl({ crn: "1234", termCode: "202631" }), null);
  assert.equal(getSyllabusUrl({ crn: "123456", termCode: "202631" }), null);
  assert.equal(getSyllabusUrl({ crn: "1234a", termCode: "202631" }), null);
  assert.equal(getSyllabusUrl({ crn: "12345", termCode: "2026" }), null);
  assert.equal(getSyllabusUrl({ crn: "12345", termCode: "2026311" }), null);
  assert.equal(getSyllabusUrl({ crn: "12345", termCode: null }), null);
  assert.equal(
    getSyllabusUrl({
      syllabusUrl: "https://compass-ssb.tamu.edu/syllabus",
      crn: null,
      termCode: "202631",
    }),
    null,
  );
});

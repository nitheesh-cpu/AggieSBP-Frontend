// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { toSectionsCourseId } from "./course-code.ts";

test("toSectionsCourseId normalizes real course codes", () => {
  assert.equal(toSectionsCourseId("MATH 152"), "MATH152");
  assert.equal(toSectionsCourseId("csce221"), "CSCE221");
  assert.equal(toSectionsCourseId(" ENGR  216 "), "ENGR216");
  assert.equal(toSectionsCourseId("CHEM 117L"), "CHEM117L");
});

test("toSectionsCourseId rejects hand-typed RateMyProfessors courses", () => {
  for (const raw of ["CALCULUS", "M152", "MAH151", "MATH15", "MATH1520", "", null, undefined]) {
    assert.equal(toSectionsCourseId(raw), null, String(raw));
  }
});

// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import type { CourseDetail } from "./api.ts";
import {
  courseJsonLd,
  faqJsonLd,
  jsonLdString,
  SEAT_ALERT_FAQ,
  topRatedProfessors,
} from "./answer-content.ts";

type Prof = NonNullable<CourseDetail["professors"]>[number];
const prof = (name: string, courseRating: number | null, courseReviewCount: number, id?: string): Prof =>
  ({ name, courseRating, courseReviewCount, id }) as Prof;

test("topRatedProfessors keeps well-reviewed professors, best first, ties to more reviews", () => {
  const course = {
    professors: [
      prof("Low Count", 5, 9),
      prof("Mid", 4.2, 40, "a"),
      prof("Top Fewer", 4.9, 12, "b"),
      prof("Top More", 4.9, 80, "c"),
      prof("No Rating", null, 100),
      prof("  ", 4.95, 50),
      prof("Bad", 7, 50),
    ],
  };
  assert.deepEqual(
    topRatedProfessors(course).map((p) => p.name),
    ["Top More", "Top Fewer", "Mid"],
  );
  assert.deepEqual(topRatedProfessors(course, 1), [
    { id: "c", name: "Top More", rating: 4.9, reviews: 80 },
  ]);
});

test("topRatedProfessors orders equal shown ratings by review count", () => {
  const course = { professors: [prof("Raw Higher", 4.92, 75), prof("More Reviews", 4.88, 84)] };
  assert.deepEqual(topRatedProfessors(course).map((p) => p.name), ["More Reviews", "Raw Higher"]);
});

test("topRatedProfessors is empty without professors", () => {
  assert.deepEqual(topRatedProfessors({}), []);
  assert.deepEqual(topRatedProfessors({ professors: [prof("Only", 4, 3)] }), []);
});

test("courseJsonLd describes the course and its breadcrumbs", () => {
  const [courseLd, crumbs] = courseJsonLd(
    {
      code: "csce121",
      name: "Introduction to Program Design and Concepts",
      description: "  Computation  to enhance\nproblem solving. ",
      credits: 4,
      prerequisites: { text: "Programming course" },
    },
    "https://aggiesbp.com",
  ) as [Record<string, unknown>, { itemListElement: Array<{ item: string; name: string }> }];
  assert.equal(courseLd["@type"], "Course");
  assert.equal(courseLd.name, "CSCE 121: Introduction to Program Design and Concepts");
  assert.equal(courseLd.courseCode, "CSCE 121");
  assert.equal(courseLd.url, "https://aggiesbp.com/course/CSCE121");
  assert.equal(courseLd.description, "Computation to enhance problem solving.");
  assert.equal(courseLd.numberOfCredits, 4);
  assert.equal(courseLd.coursePrerequisites, "Programming course");
  assert.equal(crumbs.itemListElement.at(-1)?.item, "https://aggiesbp.com/course/CSCE121");
  assert.equal(crumbs.itemListElement.at(-1)?.name, "CSCE 121");
});

test("courseJsonLd leaves out empty fields and accepts a prerequisite list", () => {
  const [courseLd] = courseJsonLd(
    { code: "MATH 151", name: "", description: "", credits: 0, prerequisites: ["MATH 150", "MATH 140"] },
    "https://aggiesbp.com",
  ) as [Record<string, unknown>];
  assert.equal(courseLd.name, "MATH 151");
  assert.equal("description" in courseLd, false);
  assert.equal("numberOfCredits" in courseLd, false);
  assert.equal(courseLd.coursePrerequisites, "MATH 150, MATH 140");
});

test("faqJsonLd maps every question and answer", () => {
  const ld = faqJsonLd(SEAT_ALERT_FAQ);
  assert.equal(ld["@type"], "FAQPage");
  assert.equal(ld.mainEntity.length, SEAT_ALERT_FAQ.length);
  assert.equal(ld.mainEntity[0].acceptedAnswer.text, SEAT_ALERT_FAQ[0].answer);
});

test("jsonLdString cannot close a script tag", () => {
  assert.equal(jsonLdString({ a: "</script>" }).includes("</"), false);
});

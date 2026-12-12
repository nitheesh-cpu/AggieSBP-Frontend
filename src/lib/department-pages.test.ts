// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import type { Course, Department, Professor } from "./api.ts";
import {
  compareCourseCodes,
  departmentIntro,
  departmentName,
  publishedDepartments,
  topProfessors,
} from "./department-pages.ts";
import {
  departmentCanonicalPath,
  departmentDescription,
  departmentTitle,
} from "./seo-metadata.ts";

const dept = (code: string, courses: number, name = `${code} - ${code} Studies`) =>
  ({ code, name, courses, avgGpa: 2.79 }) as unknown as Department;

test("departmentName strips the code prefix and falls back to the code", () => {
  assert.equal(departmentName({ code: "MATH", name: "MATH - Mathematics" }), "Mathematics");
  assert.equal(departmentName({ code: "MATH", name: "Mathematics" }), "Mathematics");
  assert.equal(departmentName({ code: "AALO", name: "AALO - " }), "AALO");
  assert.equal(departmentName({ code: "ENGR", name: "" }), "ENGR");
});

test("publishedDepartments keeps only departments with course data, sorted by code", () => {
  const out = publishedDepartments([dept("MATH", 86), dept("AALO", 0), dept("ACCT", 12)]);
  assert.deepEqual(
    out.map((d) => d.code),
    ["ACCT", "MATH"],
  );
});

test("topProfessors drops unreviewed professors, sorts by reviews and trims", () => {
  const p = (name: string, total_reviews: number) => ({ name, total_reviews }) as Professor;
  const out = topProfessors([p("Zed", 5), p("None", 0), p("Amy", 5), p("Top", 40)], 3);
  assert.deepEqual(
    out.map((x) => x.name),
    ["Top", "Amy", "Zed"],
  );
});

test("compareCourseCodes orders numerically inside a subject", () => {
  const codes = ["MATH 1000", "MATH 99", "MATH 152H", "MATH 152"];
  assert.deepEqual(codes.sort(compareCourseCodes), ["MATH 99", "MATH 152", "MATH 152H", "MATH 1000"]);
});

test("department title and description lead with the GPA", () => {
  const d = dept("MATH", 86, "MATH - Mathematics");
  assert.equal(departmentCanonicalPath("math"), "/departments/MATH");
  assert.equal(
    departmentTitle(d),
    "Texas A&M MATH Courses: Avg GPA 2.79 & Top Professors | AggieSB+",
  );
  const text = departmentDescription(d);
  assert.match(text, /^Mathematics \(MATH\) at Texas A&M: average GPA 2\.79 across 86 courses/);
  assert.ok(text.length <= 160, text);

  const noGpa = { ...d, avgGpa: null } as unknown as Department;
  assert.equal(departmentTitle(noGpa), "Texas A&M MATH Courses & Professors | AggieSB+");
  assert.doesNotMatch(departmentDescription(noGpa), /GPA \d/);
});

const course = (code: string, avgGPA: number, enrollment = 100) =>
  ({ id: code.replace(" ", ""), code, avgGPA, enrollment }) as unknown as Course;
const prof = (name: string, total_reviews: number) =>
  ({ id: name, name, total_reviews }) as unknown as Professor;

test("departmentIntro builds every sentence from full data", () => {
  const courses = [
    course("CSCE 110", 2.6),
    course("CSCE 121", 2.9),
    course("CSCE 221", 3.1),
    course("CSCE 313", 3.3),
    course("CSCE 411", 3.6),
    course("CSCE 481", 3.8),
    course("CSCE 999", -1),
  ];
  const out = departmentIntro({ code: "CSCE", avgGpa: 3.21 }, courses, [
    prof("A Prof", 10),
    prof("Teresa Leyk", 154),
  ]);
  assert.deepEqual(out, [
    "6 of 7 CSCE courses have grade data.",
    "The department average GPA is 3.21.",
    "Highest average GPA: CSCE 481, CSCE 411 and CSCE 313.",
    "Lowest average GPA: CSCE 110, CSCE 121 and CSCE 221.",
    "Teresa Leyk is the most reviewed professor, with 154 reviews.",
  ]);
});

test("departmentIntro skips the GPA sentence when the department has none", () => {
  const out = departmentIntro({ code: "AERS", avgGpa: null }, [course("AERS 101", 3.5)], []);
  assert.ok(!out.some((s) => s.includes("department average")));
});

test("departmentIntro skips the professor sentence with no reviewed professors", () => {
  const out = departmentIntro({ code: "MATH", avgGpa: 2.8 }, [course("MATH 151", 2.8)], [
    prof("No Reviews", 0),
  ]);
  assert.ok(!out.some((s) => s.includes("most reviewed")));
});

test("departmentIntro says nothing about grades when no course has grade data", () => {
  const out = departmentIntro(
    { code: "ZZZZ", avgGpa: null },
    [course("ZZZZ 100", -1), course("ZZZZ 200", -1)],
    [prof("Pat Lee", 1)],
  );
  assert.deepEqual(out, ["Pat Lee is the most reviewed professor, with 1 review."]);
});

test("departmentIntro ignores tiny classes when ranking and needs at least two", () => {
  const out = departmentIntro(
    { code: "ABCD", avgGpa: 3 },
    [course("ABCD 100", 4.0, 5), course("ABCD 200", 3.0, 100)],
    [],
  );
  assert.deepEqual(out, ["2 of 2 ABCD courses have grade data.", "The department average GPA is 3.00."]);
});

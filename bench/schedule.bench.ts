// Deterministic workload for the planner's schedule generator (Fast Anything benchmark).
// Run: node bench/schedule.bench.ts
import { generateSchedules, type Day, type GenCourse, type GenSection, type Pool } from "../src/lib/planner/schedule.ts";

let seed = 12345;
const rand = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];

const PATTERNS: Day[][] = [["M", "W", "F"], ["T", "R"], ["M", "W"], ["T"], ["R"], ["F"]];
const STARTS = [480, 535, 590, 645, 700, 755, 810, 865, 920, 975, 1050];

function makeCourse(code: string, lectures: number, labs: number): GenCourse {
  const sections: GenSection[] = [];
  const add = (type: string, n: number, len: number) => {
    for (let i = 0; i < n; i++) {
      const days = pick(PATTERNS);
      const start = pick(STARTS);
      const known = rand() > 0.25;
      sections.push({
        crn: `${code}-${type}-${i}`,
        course: code,
        section: String(500 + i),
        type,
        meetings: [{ days, start, end: start + (days.length === 3 ? len : Math.round(len * 1.5)) }],
        open: rand() > 0.2,
        instructor: known ? `Prof ${code} ${i % 7}` : null,
        easiness: known ? Math.round(rand() * 100) : null,
      });
    }
  };
  add("LEC", lectures, 50);
  if (labs) add("LAB", labs, 110);
  return { code, sections, courseEasiness: rand() > 0.3 ? Math.round(rand() * 100) : null };
}

const fixed = [
  makeCourse("CSCE 314", 12, 0),
  makeCourse("MATH 304", 18, 0),
  makeCourse("PHYS 207", 10, 24),
];
const pools: Pool[] = [
  { name: "Science elective", pick: 1, courses: ["CHEM 107", "BIOL 111", "GEOL 101", "ASTR 111"].map((c) => makeCourse(c, 8, 16)) },
  { name: "Culture", pick: 2, courses: ["HIST 105", "ENGL 210", "PHIL 111", "ANTH 201", "COMM 203", "ARTS 150"].map((c) => makeCourse(c, 14, 0)) },
];

const prefsList = [
  {},
  { openOnly: true },
  { earliest: 535 },
  { daysOff: ["F"] as Day[] },
  { latest: 1020, openOnly: true },
];

const lines: string[] = [];
for (const prefs of prefsList) {
  const r = generateSchedules(fixed, pools, prefs, { perOption: 5 });
  lines.push(`tried=${r.tried} found=${r.found} truncated=${r.truncated} impossible=${r.impossible.join(",")}`);
  for (const o of r.options.slice(0, 5)) {
    lines.push(`  ${o.courses.join("|")} :: ${o.schedules.map((s) => `${s.score}/${s.easiness}/${s.days}`).join(" ")}`);
  }
}
console.log(lines.join("\n"));

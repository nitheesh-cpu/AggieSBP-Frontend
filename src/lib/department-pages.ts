/**
 * Pure helpers for the server-rendered department pages (/browse and
 * /departments/[code]). No runtime imports so they can be unit tested
 * (department-pages.test.ts).
 */
import type { Course, Department, Professor } from "./api";

/** "MATH - Mathematics" -> "Mathematics"; falls back to the code. */
export function departmentName(dept: Pick<Department, "code" | "name">): string {
  const code = dept.code.trim();
  const name = (dept.name ?? "").trim();
  const prefix = new RegExp(`^${code}\\s*[-–:]\\s*`, "i");
  const stripped = name.replace(prefix, "").trim();
  return stripped || code;
}

/**
 * Departments that get a page: official subject codes that have courses with
 * grade data. The rest would be empty pages (thin, and nothing to link to).
 */
export function publishedDepartments<T extends Pick<Department, "code" | "courses">>(
  departments: T[],
): T[] {
  return departments
    .filter((d) => d.code && d.courses > 0)
    .sort((a, b) => a.code.localeCompare(b.code));
}

/** Professors with the most reviews first; ones with none are left out. */
export function topProfessors<T extends Pick<Professor, "total_reviews" | "name">>(
  professors: T[],
  limit = 24,
): T[] {
  return professors
    .filter((p) => (p.total_reviews ?? 0) > 0)
    .sort(
      (a, b) =>
        (b.total_reviews ?? 0) - (a.total_reviews ?? 0) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
}

/** Numeric order inside a subject: MATH 99 before MATH 100, then by suffix. */
export function compareCourseCodes(a: string, b: string): number {
  const num = (code: string) => Number(code.match(/(\d+)/)?.[1] ?? 0);
  return num(a) - num(b) || a.localeCompare(b);
}

/** Courses below this enrollment are too small a sample to rank by GPA. */
const INTRO_MIN_ENROLLMENT = 30;

export type IntroPart =
  | string
  | { kind: "course"; course: Course }
  | { kind: "professor"; professor: Professor };

function introCourseCode(code: string): string {
  const compact = code.replace(/\s+/g, "").toUpperCase();
  const match = compact.match(/^([A-Z]+)(\d+[A-Z]?)$/);
  return match ? `${match[1]} ${match[2]}` : code.trim().toUpperCase();
}

function courseList(courses: Course[]): IntroPart[] {
  const parts: IntroPart[] = [];
  courses.forEach((course, i) => {
    if (i > 0) parts.push(i === courses.length - 1 ? " and " : ", ");
    parts.push({ kind: "course", course });
  });
  return parts;
}

/**
 * Sentences for the top of a department page, as parts so the page can link
 * course codes and the professor. Every sentence is skipped when its data is
 * missing; nothing is guessed.
 */
export function departmentIntroParts(
  dept: Pick<Department, "code" | "avgGpa">,
  courses: Course[],
  professors: Pick<Professor, "id" | "name" | "total_reviews">[],
): IntroPart[][] {
  const out: IntroPart[][] = [];
  const graded = courses.filter(
    (c) => typeof c.avgGPA === "number" && Number.isFinite(c.avgGPA) && c.avgGPA >= 0,
  );

  if (graded.length > 0) {
    const noun = graded.length === 1 ? "course has" : "courses have";
    out.push([`${graded.length.toLocaleString("en-US")} of ${courses.length.toLocaleString("en-US")} ${dept.code} ${noun} grade data.`]);
  }
  if (typeof dept.avgGpa === "number" && Number.isFinite(dept.avgGpa) && dept.avgGpa >= 0) {
    out.push([`The department average GPA is ${dept.avgGpa.toFixed(2)}.`]);
  }

  const sample = graded.filter((c) => (c.enrollment ?? 0) >= INTRO_MIN_ENROLLMENT);
  const n = Math.min(3, Math.floor(sample.length / 2));
  if (n >= 1) {
    const byGpa = [...sample].sort(
      (a, b) => b.avgGPA - a.avgGPA || a.code.localeCompare(b.code),
    );
    const high = byGpa.slice(0, n);
    const low = byGpa.slice(-n).reverse();
    out.push(["Highest average GPA: ", ...courseList(high), "."]);
    out.push(["Lowest average GPA: ", ...courseList(low), "."]);
  }

  const top = [...professors]
    .filter((p) => (p.total_reviews ?? 0) > 0)
    .sort((a, b) => b.total_reviews - a.total_reviews || a.name.localeCompare(b.name))[0];
  if (top) {
    out.push([
      { kind: "professor", professor: top as Professor },
      ` is the most reviewed professor, with ${top.total_reviews.toLocaleString("en-US")} ${top.total_reviews === 1 ? "review" : "reviews"}.`,
    ]);
  }
  return out;
}

/** Plain-text sentences of departmentIntroParts. */
export function departmentIntro(
  dept: Pick<Department, "code" | "avgGpa">,
  courses: Course[],
  professors: Pick<Professor, "id" | "name" | "total_reviews">[],
): string[] {
  return departmentIntroParts(dept, courses, professors).map((parts) =>
    parts
      .map((p) =>
        typeof p === "string"
          ? p
          : p.kind === "course"
            ? introCourseCode(p.course.code)
            : p.professor.name,
      )
      .join(""),
  );
}

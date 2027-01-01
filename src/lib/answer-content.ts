/**
 * Question-and-answer text and schema.org JSON-LD for search and AI answers
 * (Google AI Overviews, ChatGPT and Perplexity search). Google builds AI
 * Overviews from its normal index, so what counts is plain, visible text that
 * answers the question and markup that matches it (D-056). Every fact here must
 * be true of the live site: no rankings we made up, no "best" claims.
 * Pure functions with relative imports so seo-metadata-style unit tests run
 * under `node --test` (answer-content.test.ts).
 */
import type { CourseDetail, ProfessorDetail } from "./api.ts";
import {
  courseCanonicalPath,
  departmentCanonicalPath,
  formatCourseCode,
  mainCourses,
  professorCanonicalPath,
} from "./seo-metadata.ts";

export interface Faq {
  question: string;
  answer: string;
}

/**
 * Shown on /alerts, sent as FAQPage JSON-LD there, and listed in /llms.txt.
 * Facts: the watcher runs every minute and reads live status (backend D-050),
 * the cap is 100 watches (backend D-033), there is no paid tier.
 */
export const SEAT_ALERT_FAQ: Faq[] = [
  {
    question: "How do I get notified when a full Texas A&M class opens?",
    answer:
      "Sign in to AggieSB+, add the section you want (from a course page, from the AggieSB+ extension in College Scheduler, or by subject, course, section and CRN), and turn on notifications on your phone or computer. When a seat opens in that section, AggieSB+ sends you a notification.",
  },
  {
    question: "How often does AggieSB+ check for open seats?",
    answer:
      "About once a minute. Each check reads the current open or closed status of every watched section from the Texas A&M class schedule.",
  },
  {
    question: "Does a seat alert register me for the class?",
    answer:
      "No. The alert only tells you that a seat opened. You still register in Howdy, and another student can take the seat first, so register as soon as you get the alert.",
  },
  {
    question: "Do I need the browser extension?",
    answer:
      "No. You can add alerts on the website. The Chrome and Firefox extension adds a watch button in College Scheduler, so you can watch a section straight from your registration results.",
  },
  {
    question: "Does it work on iPhone?",
    answer:
      "Yes. Apple only sends web notifications to apps on the Home Screen, so open aggiesbp.com/alerts in Safari, tap Share, choose Add to Home Screen, then open AggieSB+ from the new icon and turn on notifications.",
  },
  {
    question: "How many sections can I watch?",
    answer: "Up to 100 sections at a time.",
  },
  {
    question: "Is it free?",
    answer: "Yes. AggieSB+ has no paid features.",
  },
  {
    question: "Is AggieSB+ run by Texas A&M?",
    answer:
      "No. AggieSB+ is an unofficial companion to Aggie Schedule Builder, built by students and not affiliated with Texas A&M University.",
  },
];

export function faqJsonLd(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

/** JSON for a <script type="application/ld+json">; "<" escaped so it can't close the tag. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** A course rating from fewer reviews than this is too noisy to call out. */
export const MIN_REVIEWS_FOR_TOP_RATED = 10;

export interface TopRatedProfessor {
  id?: string;
  name: string;
  /** Average rating (out of 5) from this course's reviews only. */
  rating: number;
  reviews: number;
}

/**
 * Professors with the highest rating from reviews of this course, so the page
 * answers "who is the best professor for MATH 151" in plain text. Only
 * professors with at least MIN_REVIEWS_FOR_TOP_RATED course reviews count;
 * equal shown ratings (one decimal) go to the one with more reviews.
 */
export function topRatedProfessors(
  course: Pick<CourseDetail, "professors">,
  limit = 3,
): TopRatedProfessor[] {
  return (course.professors ?? [])
    .flatMap((p) => {
      const rating = p.courseRating;
      const reviews = p.courseReviewCount ?? 0;
      if (
        typeof rating !== "number" ||
        !Number.isFinite(rating) ||
        rating <= 0 ||
        rating > 5 ||
        reviews < MIN_REVIEWS_FOR_TOP_RATED ||
        !p.name?.trim()
      ) {
        return [];
      }
      return [{ id: p.id, name: p.name.trim(), rating, reviews }];
    })
    // Compare at the shown precision, so three "4.9"s are ordered by review count
    .sort((a, b) => Math.round(b.rating * 10) - Math.round(a.rating * 10) || b.reviews - a.reviews)
    .slice(0, limit);
}

function prerequisiteText(prereqs: CourseDetail["prerequisites"]): string | null {
  if (!prereqs) return null;
  const text = Array.isArray(prereqs) ? prereqs.join(", ") : prereqs.text;
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  return clean || null;
}

/** "CSCE 314" or "csce314" -> "CSCE"; null when no subject prefix exists. */
export function courseSubjectCode(code: string): string | null {
  const formatted = formatCourseCode(code);
  const match = formatted.match(/^([A-Z]+)\s+\d+[A-Z]?$/);
  return match ? match[1] : null;
}

/**
 * Self-contained factual GPA statement for a course page (D-056).
 * Returns null when the course has no official grade data (D-012).
 */
export function courseGpaSummary(
  course: Pick<CourseDetail, "code" | "avgGPA" | "gpaScope" | "gpaLastYear">,
): string | null {
  if (typeof course.avgGPA !== "number" || !Number.isFinite(course.avgGPA) || course.avgGPA < 0) {
    return null;
  }
  const code = formatCourseCode(course.code);
  const scope =
    course.gpaScope === "all"
      ? course.gpaLastYear
        ? ` (all semesters through ${course.gpaLastYear})`
        : " (all semesters on record)"
      : " (last 4 semesters)";
  return `The average GPA for ${code} at Texas A&M is ${course.avgGPA.toFixed(2)}${scope}.`;
}

/**
 * Self-contained factual summary for a professor page (D-056).
 * Uses only real rating/review/course fields from the API (D-012).
 */
export function professorAnswerSummary(
  professor: Pick<
    ProfessorDetail,
    "name" | "overall_rating" | "total_reviews" | "would_take_again_percent" | "courses"
  >,
): string | null {
  const name = (professor.name ?? "").replace(/\s+/g, " ").trim();
  if (!name) return null;
  const reviews = professor.total_reviews ?? 0;
  const courses = mainCourses(professor);
  const parts: string[] = [];

  if (typeof professor.overall_rating === "number" && Number.isFinite(professor.overall_rating) && reviews > 0) {
    const reviewLabel = `${reviews.toLocaleString("en-US")} student ${reviews === 1 ? "review" : "reviews"}`;
    const takeAgain =
      typeof professor.would_take_again_percent === "number" &&
      Number.isFinite(professor.would_take_again_percent)
        ? `, with ${Math.round(professor.would_take_again_percent)}% saying they would take again`
        : "";
    parts.push(`${name} is rated ${professor.overall_rating.toFixed(1)}/5 at Texas A&M from ${reviewLabel}${takeAgain}.`);
  } else if (reviews > 0) {
    const reviewLabel = `${reviews.toLocaleString("en-US")} student ${reviews === 1 ? "review" : "reviews"}`;
    parts.push(`${name} has ${reviewLabel} at Texas A&M.`);
  }

  if (courses.length > 0) {
    const list =
      courses.length === 1
        ? courses[0]
        : `${courses.slice(0, -1).join(", ")} and ${courses[courses.length - 1]}`;
    parts.push(parts.length > 0 ? `Teaches ${list}.` : `${name} teaches ${list} at Texas A&M.`);
  }

  return parts.length > 0 ? parts.join(" ") : null;
}

/**
 * Course and BreadcrumbList JSON-LD for a course page. No ratings in the
 * markup: they come from another site, and Google's review snippet rules
 * forbid marking up reviews collected elsewhere.
 */
export function courseJsonLd(
  course: Pick<CourseDetail, "code" | "name" | "description" | "credits" | "prerequisites"> &
    Partial<Pick<CourseDetail, "avgGPA">>,
  siteUrl: string,
) {
  const code = formatCourseCode(course.code);
  const name = course.name?.trim();
  const url = `${siteUrl}${courseCanonicalPath(course)}`;
  const description = (course.description ?? "").replace(/\s+/g, " ").trim();
  const prerequisites = prerequisiteText(course.prerequisites);
  const subject = courseSubjectCode(course.code);
  const hasPublishedDepartment =
    !!subject && typeof course.avgGPA === "number" && Number.isFinite(course.avgGPA) && course.avgGPA >= 0;

  const courseLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: name ? `${code}: ${name}` : code,
    courseCode: code,
    url,
    provider: {
      "@type": "CollegeOrUniversity",
      name: "Texas A&M University",
      sameAs: "https://www.tamu.edu",
    },
  };
  if (description) courseLd.description = description;
  if (typeof course.credits === "number" && course.credits > 0) {
    courseLd.numberOfCredits = course.credits;
  }
  if (prerequisites) courseLd.coursePrerequisites = prerequisites;

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: hasPublishedDepartment
      ? [
          { "@type": "ListItem", position: 1, name: "AggieSB+", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Departments", item: `${siteUrl}/departments` },
          {
            "@type": "ListItem",
            position: 3,
            name: subject,
            item: `${siteUrl}${departmentCanonicalPath(subject)}`,
          },
          { "@type": "ListItem", position: 4, name: code, item: url },
        ]
      : [
          { "@type": "ListItem", position: 1, name: "AggieSB+", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Courses", item: `${siteUrl}/courses` },
          { "@type": "ListItem", position: 3, name: code, item: url },
        ],
  };

  return [courseLd, breadcrumbs];
}

// Store listings; same URLs as src/components/home/home-shared.ts (not imported:
// lib files stay free of component imports so node --test can load them).
const CHROME_WEB_STORE_URL =
  "https://chromewebstore.google.com/detail/aggiesb+-registration-ass/glckdcnecomhlmlegmjdceblibmaljpm";
const FIREFOX_ADDONS_URL =
  "https://addons.mozilla.org/en-US/firefox/addon/aggie-schedule-builder-plus/";

/** WebSite and Organization graph for the home page. No ratings. */
export function siteGraphJsonLd(siteUrl: string): object {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "Aggie Schedule Builder Plus",
        alternateName: ["AggieSB+", "AggieSB Plus", "Aggie SB+"],
        url: siteUrl,
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "Aggie Schedule Builder Plus",
        alternateName: ["AggieSB+", "AggieSB Plus"],
        url: siteUrl,
        description:
          "An unofficial, student-built companion to Texas A&M's Aggie Schedule Builder with grade distributions, professor ratings, seat alerts and a schedule planner.",
        sameAs: [CHROME_WEB_STORE_URL, FIREFOX_ADDONS_URL],
      },
    ],
  };
}

/**
 * ProfilePage and BreadcrumbList for a professor page. Deliberately no rating,
 * review, jobTitle or department fields: ratings come from another site.
 */
export function professorJsonLd(
  professor: Pick<ProfessorDetail, "id" | "name" | "departments">,
  siteUrl: string,
): object[] {
  const name = (professor.name ?? "").trim();
  const url = `${siteUrl}${professorCanonicalPath(professor)}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      url,
      isPartOf: { "@id": `${siteUrl}/#website` },
      mainEntity: {
        "@type": "Person",
        name,
        worksFor: {
          "@type": "CollegeOrUniversity",
          name: "Texas A&M University",
          sameAs: "https://www.tamu.edu",
        },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "AggieSB+", item: siteUrl },
        { "@type": "ListItem", position: 2, name: "Professors", item: `${siteUrl}/professors` },
        { "@type": "ListItem", position: 3, name, item: url },
      ],
    },
  ];
}

export function departmentBreadcrumbJsonLd(code: string, label: string, siteUrl: string): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "AggieSB+", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Departments", item: `${siteUrl}/departments` },
      { "@type": "ListItem", position: 3, name: label, item: `${siteUrl}${departmentCanonicalPath(code)}` },
    ],
  };
}

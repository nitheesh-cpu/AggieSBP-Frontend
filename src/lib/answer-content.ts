/**
 * Question-and-answer text and schema.org JSON-LD for search and AI answers
 * (Google AI Overviews, ChatGPT and Perplexity search). Google builds AI
 * Overviews from its normal index, so what counts is plain, visible text that
 * answers the question and markup that matches it (D-056). Every fact here must
 * be true of the live site: no rankings we made up, no "best" claims.
 * Pure functions with relative imports so seo-metadata-style unit tests run
 * under `node --test` (answer-content.test.ts).
 */
import type { CourseDetail } from "./api.ts";
import { courseCanonicalPath, formatCourseCode } from "./seo-metadata.ts";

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

/**
 * Course and BreadcrumbList JSON-LD for a course page. No ratings in the
 * markup: they come from another site, and Google's review snippet rules
 * forbid marking up reviews collected elsewhere.
 */
export function courseJsonLd(
  course: Pick<CourseDetail, "code" | "name" | "description" | "credits" | "prerequisites">,
  siteUrl: string,
) {
  const code = formatCourseCode(course.code);
  const name = course.name?.trim();
  const url = `${siteUrl}${courseCanonicalPath(course)}`;
  const description = (course.description ?? "").replace(/\s+/g, " ").trim();
  const prerequisites = prerequisiteText(course.prerequisites);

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
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "AggieSB+", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Courses", item: `${siteUrl}/courses` },
      { "@type": "ListItem", position: 3, name: code, item: url },
    ],
  };

  return [courseLd, breadcrumbs];
}

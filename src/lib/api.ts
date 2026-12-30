import { trackedFetch } from "@/lib/analytics";
import { API_BASE_URL, PUBLIC_API_BASE_URL } from "@/lib/api-base";

/** Headers for authenticated API calls when frontend and API are on different origins (cookies won't be sent). */
async function authHeaders(
  extra?: Record<string, string>,
): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extra,
  };
  if (typeof window === "undefined") return headers;
  try {
    const Session = (await import("supertokens-auth-react/recipe/session"))
      .default;
    const token = await Session.getAccessToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  } catch {
    // not logged in or Session not ready
  }
  return headers;
}

// Development mode - set to true to use mock data
// const USE_MOCK_DATA = false; // Set to true if you want to use mock data

export interface Department {
  id: string;
  code: string;
  name: string;
  category: "stem" | "liberal-arts" | "business" | "agriculture";
  courses: number;
  professors: number;
  avgGpa: number | null;
  rating: number | null;
  topCourses: string[];
  description: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  department: {
    id: string;
    name: string;
  };
  credits: number;
  avgGPA: number;
  difficulty: string;
  enrollment: number;
  sections: number;
  /** Average RateMyProfessor rating of this course's professors; null without reviews. */
  rating: number | null;
  description: string;
  tags: string[];
  sectionAttributes: string[];
}

// Python-computed statistics over a professor's (or one course's) reviews.
// Each percentage comes with the number of reviews that reported it.
export interface ReviewStats {
  review_count?: number;
  would_take_again_pct?: number | null;
  would_take_again_n?: number;
  grade_distribution?: Record<string, number>;
  grades_reported_n?: number;
  attendance_mandatory_pct?: number | null;
  attendance_n?: number;
  textbook_used_pct?: number | null;
  textbook_n?: number;
  recent_window_years?: number;
  avg_rating_recent?: number | null;
  recent_n?: number;
  avg_rating_older?: number | null;
  older_n?: number;
  first_review_date?: string | null;
  last_review_date?: string | null;
}

// Summary field name -> one list of cited RMP review IDs per claim.
export type SummaryCitations = Record<string, string[][]>;

export interface CourseSummary {
  courseCode?: string | null;
  teaching?: string | null;
  exams?: string | null;
  grading?: string | null;
  workload?: string | null;
  personality?: string | null;
  policies?: string | null;
  other?: string | null;
  tips?: string[] | null;
  reviewStats?: ReviewStats | null;
  citations?: SummaryCitations | null;
  reviewCount?: number | null;
  confidence?: number | null;
}

export interface CourseDetail {
  code: string;
  name: string;
  description: string;
  credits: number;
  /** -1 when there is no grade data at all. */
  avgGPA: number;
  /** "recent" = last 4 semesters, "all" = every semester on record. */
  gpaScope?: "recent" | "all" | null;
  gpaLastYear?: string | null;
  difficulty: string;
  enrollment?: number;
  enrollmentYear?: string | null;
  /** Section count in sectionsTermCode (the latest College Station term). */
  sections?: number;
  sectionsTermCode?: string | null;
  rating?: number;
  lectureHours?: number;
  labHours?: number;
  otherHours?: number | null;
  professors?: Array<{
    id?: string; // Optional for ANEX-only data
    name: string;
    rating?: number | null; // Overall RMP rating; optional for ANEX-only data
    overallRating?: number | null;
    courseRating?: number | null; // Rating from this course's reviews only
    courseReviewCount?: number;
    reviews?: number; // Legacy field
    totalReviews?: number; // New field from API
    confidence?: number; // Confidence score for AI summary
    gradeDistribution?: {
      A: number;
      B: number;
      C: number;
      D: number;
      F: number;
    };
    // "all": gradeDistribution sums every semester (from grades), otherwise
    // it is the latest semester's.
    gradeScope?: "latest" | "all";
    teachingStyle?: string;
    description?: string; // Legacy AI-generated summary
    courseSummary?: CourseSummary; // New structured AI-generated summary
    overallSummary?: OverallSummary | null;
    otherCourseSummaries?: CourseSummary[] | null;
    grades?: {
      avgGpa?: number | null;
      totalStudents?: number | null;
      distribution?: {
        A: number;
        B: number;
        C: number;
        D: number;
        F: number;
      };
    } | null;
    tag_frequencies?: { [tag: string]: number }; // Dictionary of tags and their frequencies
  }>;
  prerequisites?: string[] | {
    text?: string;
    courses?: string[];
    groups?: string[][];
  };
  corequisites?: {
    text?: string;
    courses?: string[];
    groups?: string[][];
  };
  crossListings?: string[];
  relatedCourses?: Array<{
    code: string;
    name: string;
    similarity: number;
  }>;
  sectionAttributes?: string[];
}

export interface Review {
  id: string;
  clarity_rating: number;
  difficulty_rating: number;
  helpful_rating: number;
  /** Quality rating (1-5); null when the review has none. */
  overall_rating: number | null;
  course_code?: string | null;
  course_name?: string | null;
  would_take_again: boolean;
  grade: string;
  review_text: string;
  review_date: string;
  tags: string[];
  thumbs_up: number;
  thumbs_down: number;
  attendance_mandatory: string;
  textbook_use: string;
}

export interface CourseReviews {
  course: {
    id: string;
    code: string;
    name: string;
  };
  professor: {
    id: string;
    name: string;
  };
  summary: {
    total_reviews: number;
    avg_clarity: number;
    avg_difficulty: number;
    avg_helpfulness: number;
    avg_overall: number;
    would_take_again_percent: number;
  };
  reviews: Review[];
  pagination: {
    total: number;
    limit: number;
    skip: number;
    has_more: boolean;
  };
}

export interface DepartmentsInfo {
  summary: {
    total_departments: number;
    total_courses: number;
    total_professors: number;
    overall_avg_gpa: number;
    overall_avg_rating: number;
    stem_departments: number;
    liberal_arts_departments: number;
  };
  top_departments_by_courses: Array<{
    code: string;
    name: string;
    courses: number;
    professors: number;
    avgGpa: number;
    rating: number;
  }>;
  recent_semesters: Array<{
    year: string;
    semester: string;
    departments: number;
    courses: number;
    professors: number;
    enrollment: number;
  }>;
  data_sources: {
    gpa_data: string;
    reviews: string;
    course_catalog: string;
    last_updated: string;
  };
}

export interface Professor {
  id: string;
  name: string;
  overall_rating: number | null;
  total_reviews: number;
  would_take_again_percent: number;
  departments: string[];
  courses_taught: string[];
}

export interface OverallSummary {
  sentiment: string;
  strengths: string[];
  complaints: string[];
  consistency: string;
  confidence: number;
  tldr?: string | null;
  reviewStats?: ReviewStats | null;
  citations?: SummaryCitations | null;
}

export interface ProfessorDetail {
  id: string;
  name: string;
  overall_rating: number | null;
  total_reviews: number;
  would_take_again_percent: number | null;
  departments: string[];
  courses: Array<{
    course_id: string;
    course_name: string | null;
    reviews_count: number;
    /** Rating from this course's reviews only. */
    avg_rating: number | null;
    /** Official (anex) GPA for this professor in this course. */
    avg_gpa?: number | null;
    gpa_students?: number;
    gpa_last_year?: string | null;
    tips?: string[];
  }>;
  recent_reviews?: Review[];
  tag_frequencies?: { [tag: string]: number }; // Dictionary of tags and their frequencies
  overall_summary?: string; // AI-generated summary of reviews (legacy)
  overallSummary?: OverallSummary; // Detailed AI-generated summary
}

export interface ProfessorReviews {
  professor: {
    id: string;
    name: string;
  };
  summary: {
    total_reviews: number;
    avg_clarity: number;
    avg_difficulty: number;
    avg_helpfulness: number;
    avg_overall: number;
    would_take_again_percent: number;
  };
  reviews: Array<
    Review & {
      course: {
        id: string;
        code: string;
        name: string;
      };
    }
  >;
  pagination: {
    total: number;
    limit: number;
    skip: number;
    has_more: boolean;
  };
}

export interface CoursesParams {
  department?: string;
  limit?: number;
  skip?: number;
  search?: string;
  difficulty?: string;
  min_gpa?: number;
  max_gpa?: number;
  min_rating?: number;
  max_rating?: number;
}

export interface SitemapEntry {
  id: string;
  lastModified: Date;
  /** Professors only: lets the sitemap skip /reviews pages that have no reviews. */
  totalReviews?: number;
  /** Professors only: number of courses taught; null when the API did not send the field (old backend). */
  coursesTaught?: number | null;
}

// Helper function to handle API errors
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response
      .json()
      .catch(() => ({ detail: "An error occurred" }));
    throw new Error(
      errorData.detail || `HTTP error! status: ${response.status}`,
    );
  }
  return response.json();
}

// Departments API
export async function getDepartments(params?: {
  search?: string;
  limit?: number;
  skip?: number;
}): Promise<Department[]> {
  const url = new URL(`${API_BASE_URL}/departments`);

  if (params?.search) url.searchParams.append("search", params.search);
  if (params?.limit) url.searchParams.append("limit", params.limit.toString());
  if (params?.skip) url.searchParams.append("skip", params.skip.toString());

  const response = await trackedFetch(url.toString());
  return handleResponse<Department[]>(response);
}

// Departments Info API
export async function getDepartmentsInfo(): Promise<DepartmentsInfo> {
  const response = await trackedFetch(`${API_BASE_URL}/departments_info`);
  return handleResponse<DepartmentsInfo>(response);
}

// Courses API
export async function getCourses(
  params: CoursesParams = {},
): Promise<Course[]> {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      searchParams.append(key, value.toString());
    }
  });

  const url = `${API_BASE_URL}/courses${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
  const response = await trackedFetch(url);

  if (!response.ok) {
    throw new Error(`Failed to fetch courses: ${response.statusText}`);
  }

  return handleResponse<Course[]>(response);
}

// Course Detail API
export async function getCourseDetail(courseId: string): Promise<CourseDetail> {
  const response = await trackedFetch(`${API_BASE_URL}/course/${courseId}`);
  return handleResponse<CourseDetail>(response);
}

// Course Reviews API
export async function getCourseReviews(
  courseId: string,
  professorId: string,
  params?: {
    limit?: number;
    skip?: number;
  },
): Promise<CourseReviews> {
  const url = new URL(
    `${API_BASE_URL}/course/${courseId}/reviews/${professorId}`,
  );

  if (params?.limit) url.searchParams.append("limit", params.limit.toString());
  if (params?.skip) url.searchParams.append("skip", params.skip.toString());

  const response = await trackedFetch(url.toString());
  return handleResponse<CourseReviews>(response);
}

// Health Check API
export async function getHealthCheck(): Promise<{
  status: string;
  database: unknown;
  api_version: string;
}> {
  try {
    const response = await trackedFetch(`${API_BASE_URL}/health`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      // Add timeout for health check
    });

    if (!response.ok) {
      throw new Error(
        `Health check failed: ${response.status} ${response.statusText}`,
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Health check failed:", error);
    throw new Error(`API server is not reachable at ${PUBLIC_API_BASE_URL}`);
  }
}

// Course Comparison API
export async function compareCourses(
  courseIds: string[],
): Promise<CourseDetail[]> {
  if (courseIds.length === 0) {
    return [];
  }

  const response = await trackedFetch(`${API_BASE_URL}/courses/compare`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      course_ids: courseIds,
    }),
  });
  return handleResponse<CourseDetail[]>(response);
}

export async function compareProfessors(
  professorIds: string[],
): Promise<ProfessorDetail[]> {
  if (professorIds.length === 0) {
    return [];
  }

  const params = new URLSearchParams();
  params.append("ids", professorIds.join(","));

  const response = await trackedFetch(`${API_BASE_URL}/professors/compare?${params}`);
  return handleResponse<ProfessorDetail[]>(response);
}

// Professors API
export async function getProfessors(params?: {
  search?: string;
  department?: string;
  min_rating?: number;
  limit?: number;
  skip?: number;
}): Promise<Professor[]> {
  const url = new URL(`${API_BASE_URL}/professors`);

  if (params?.search) url.searchParams.append("search", params.search);
  if (params?.department)
    url.searchParams.append("department", params.department);
  if (params?.min_rating)
    url.searchParams.append("min_rating", params.min_rating.toString());
  if (params?.limit) url.searchParams.append("limit", params.limit.toString());
  if (params?.skip) url.searchParams.append("skip", params.skip.toString());

  const response = await trackedFetch(url.toString());
  return handleResponse<Professor[]>(response);
}

// Professor Detail API
export async function getProfessor(
  professorId: string,
): Promise<ProfessorDetail> {
  const response = await trackedFetch(`${API_BASE_URL}/professor/${professorId}`);

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Professor API error:", response.status, errorText);
    throw new Error(
      `Failed to fetch professor: ${response.status} - ${errorText}`,
    );
  }

  const data = await response.json();
  if (!data || !data.id || !data.name) {
    console.error("Invalid professor response structure:", data);
    throw new Error("Invalid response format from professor API");
  }
  return data;
}

/**
 * The reviews endpoint returns a bare array of reviews; turn it into the
 * ProfessorReviews shape the reviews page uses. Shared with the server-side
 * fetch in server-api.ts.
 *
 * The array carries no total, so pagination is inferred: a full page means
 * there may be another one.
 */
export function normalizeProfessorReviews(
  data: unknown,
  professorId: string,
  params?: { limit?: number; skip?: number },
): ProfessorReviews {
  if (Array.isArray(data)) {
    const reviews = data.map((review: Record<string, unknown>) => ({
      id: review.id,
      clarity_rating: review.clarity_rating,
      difficulty_rating: review.difficulty_rating,
      helpful_rating: review.helpful_rating,
      overall_rating: review.overall_rating,
      would_take_again: review.would_take_again,
      grade: review.grade,
      review_text: review.review_text,
      review_date: review.review_date,
      tags: review.tags || [],
      thumbs_up: review.thumbs_up,
      thumbs_down: review.thumbs_down,
      attendance_mandatory: review.attendance_mandatory,
      textbook_use: review.textbook_use,
      // There's no separate course id; the code doubles as one.
      course: {
        id: review.course_code,
        code: review.course_code,
        name: review.course_name,
      },
    }));

    const total = reviews.length;
    const avg = (key: "overall_rating" | "clarity_rating" | "difficulty_rating" | "helpful_rating") =>
      total > 0
        ? reviews.reduce((sum, r) => sum + ((r[key] as number) || 0), 0) / total
        : 0;
    const wouldTakeAgain = reviews.filter((r) => r.would_take_again === true).length;

    const limit = params?.limit || 50;
    const skip = params?.skip || 0;
    const hasMore = total >= limit;

    return {
      professor: { id: professorId, name: "" },
      summary: {
        total_reviews: total,
        avg_clarity: avg("clarity_rating"),
        avg_difficulty: avg("difficulty_rating"),
        avg_helpfulness: avg("helpful_rating"),
        avg_overall: avg("overall_rating"),
        would_take_again_percent: total > 0 ? (wouldTakeAgain / total) * 100 : 0,
      },
      reviews: reviews as unknown as ProfessorReviews["reviews"],
      pagination: {
        // At least one more review when this page came back full.
        total: skip + total + (hasMore ? 1 : 0),
        limit,
        skip,
        has_more: hasMore,
      },
    };
  }

  if (
    data &&
    typeof data === "object" &&
    Array.isArray((data as ProfessorReviews).reviews)
  ) {
    return data as ProfessorReviews;
  }

  console.error("Unexpected professor reviews response format:", data);
  throw new Error("API returned unexpected response format");
}

// Professor Reviews API
export async function getProfessorReviews(
  professorId: string,
  params?: {
    course_filter?: string;
    limit?: number;
    skip?: number;
    sort_by?: "date" | "rating" | "course";
    min_rating?: number;
    max_rating?: number;
  },
): Promise<ProfessorReviews> {
  const url = new URL(`${API_BASE_URL}/professor/${professorId}/reviews`);

  if (params?.course_filter)
    url.searchParams.append("course_filter", params.course_filter);
  if (params?.limit) url.searchParams.append("limit", params.limit.toString());
  if (params?.skip) url.searchParams.append("skip", params.skip.toString());
  if (params?.sort_by) url.searchParams.append("sort_by", params.sort_by);
  if (params?.min_rating)
    url.searchParams.append("min_rating", params.min_rating.toString());
  if (params?.max_rating)
    url.searchParams.append("max_rating", params.max_rating.toString());

  const response = await trackedFetch(url.toString());

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Professor reviews API error:", response.status, errorText);
    throw new Error(
      `Failed to fetch professor reviews: ${response.status} - ${errorText}`,
    );
  }

  return normalizeProfessorReviews(await response.json(), professorId, params);
}

// Professor Search API
export async function searchProfessors(params: {
  name?: string;
  department?: string;
  min_rating?: number;
  courses_taught?: string;
  limit?: number;
  skip?: number;
}): Promise<Professor[]> {
  const url = new URL(`${API_BASE_URL}/professors/search`);

  if (params.name) url.searchParams.append("name", params.name);
  if (params.department)
    url.searchParams.append("department", params.department);
  if (params.min_rating)
    url.searchParams.append("min_rating", params.min_rating.toString());
  if (params.courses_taught)
    url.searchParams.append("courses_taught", params.courses_taught);
  if (params.limit) url.searchParams.append("limit", params.limit.toString());
  if (params.skip) url.searchParams.append("skip", params.skip.toString());

  const response = await trackedFetch(url.toString());
  return handleResponse<Professor[]>(response);
}

// Instructors teaching recently, including those with no review profile.
export interface InstructorMatch {
  name: string;
  campus: string | null;
  term: string;
  courses: { code: string; title: string | null }[];
  grades: {
    avgGpa: number | null;
    totalStudents: number;
    distribution: { A: number; B: number; C: number; D: number; F: number };
  } | null;
}

export async function searchInstructors(name: string): Promise<InstructorMatch[]> {
  const url = new URL(`${API_BASE_URL}/instructors/search`);
  url.searchParams.append("name", name);
  const response = await trackedFetch(url.toString());
  const data = await handleResponse<{ instructors: InstructorMatch[] }>(response);
  return data.instructors;
}

// Sitemap-specific API functions for efficient bulk data fetching
export async function getAllDepartmentIds(): Promise<SitemapEntry[]> {
  try {
    const response = await trackedFetch(`${API_BASE_URL}/departments?limit=1000`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const departments = await handleResponse<Department[]>(response);
    return departments.map(dept => ({
      id: dept.id,
      lastModified: new Date() // Use current date as fallback, or get from API if available
    }));
  } catch (error) {
    console.error("Error fetching department IDs for sitemap:", error);
    return [];
  }
}

export async function getAllCourseIds(): Promise<SitemapEntry[]> {
  try {
    const response = await trackedFetch(`${API_BASE_URL}/courses?limit=50000`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const courses = await handleResponse<Course[]>(response);
    return courses.map(course => ({
      id: course.id,
      lastModified: new Date() // Use current date as fallback
    }));
  } catch (error) {
    console.error("Error fetching course IDs for sitemap:", error);
    return [];
  }
}

export async function getAllProfessorIds(): Promise<SitemapEntry[]> {
  try {
    const response = await trackedFetch(`${API_BASE_URL}/professors?limit=10000`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    const professors = await handleResponse<Professor[]>(response);
    return professors.map(prof => ({
      id: prof.id,
      lastModified: new Date(), // Use current date as fallback
      totalReviews: prof.total_reviews ?? 0,
      coursesTaught: prof.courses_taught?.length ?? null,
    }));
  } catch (error) {
    console.error("Error fetching professor IDs for sitemap:", error);
    return [];
  }
}

export async function getSitemapCounts(): Promise<{
  courses: number;
  professors: number;
  departments: number;
}> {
  try {
    const [courses, professors, departments] = await Promise.all([
      getAllCourseIds(),
      getAllProfessorIds(),
      getAllDepartmentIds()
    ]);

    return {
      courses: courses.length,
      professors: professors.length,
      departments: departments.length
    };
  } catch (error) {
    console.error("Error getting sitemap counts:", error);
    return { courses: 0, professors: 0, departments: 0 };
  }
}

// Data Stats API
export interface DataStats {
  reviews_count?: number;
  courses_count?: number;
  professors_count?: number;
  gpa_data_count?: number;
  sections_count?: number;
  last_updated?: string;
}

export async function getDataStats(): Promise<DataStats> {
  const response = await trackedFetch(`${API_BASE_URL}/data_stats`);
  return handleResponse<DataStats>(response);
}

// Terms API
export interface Term {
  termCode: string;
  termDesc: string;
  startDate: string;
  endDate: string;
  academicYear: string;
}

export async function getTerms(): Promise<Term[]> {
  const response = await trackedFetch(`${API_BASE_URL}/terms`);
  return handleResponse<Term[]>(response);
}

// Course Sections API
export interface SectionInstructor {
  name: string;
  isPrimary: boolean;
  hasCv: boolean;
  cvUrl?: string | null;
}

export interface SectionMeeting {
  daysOfWeek: string[];
  beginTime: string;
  endTime: string;
  startDate: string;
  endDate: string;
  building: string;
  room: string;
  meetingType: string;
}

export interface CourseSection {
  id: string;
  termCode: string;
  crn: string;
  dept: string;
  deptDesc: string;
  courseNumber: string;
  sectionNumber: string;
  courseTitle: string;
  creditHours: string;
  hoursLow: number;
  hoursHigh: number | null;
  campus: string;
  partOfTerm: string;
  sessionType: string;
  scheduleType: string;
  instructionType: string;
  isOpen: boolean;
  hasSyllabus: boolean;
  syllabusUrl: string | null;
  attributesText: string;
  instructors: SectionInstructor[];
  meetings: SectionMeeting[];
}

export interface DiscoverScheduleBlock {
  days: string[];
  start: string;
  end: string;
}

export interface DiscoverFitCourseMatch {
  course_key: string;
  dept: string;
  course_number: string;
  course_title: string;
  compatible_section_count: number;
  sample_section_id?: string | null;
  sample_crn?: string | null;
  /** Every section that fits the busy times (and filters). */
  sections?: DiscoverFitSection[];
}

export interface DiscoverFitSection {
  id: string;
  crn: string;
  section?: string | null;
  is_open?: boolean | null;
  instructor?: string | null;
  /** e.g. "MWF 09:10 AM-10:00 AM"; several meetings joined with "; ". */
  meetings?: string | null;
  /** This section's own title; special topics ("SPTP: COMPUTER VISION") differ by section. */
  title?: string | null;
}

export type DiscoverFitSeatFilter = "any" | "open" | "full";

export interface DiscoverFitMatchFilters {
  sectionAttributeDescs?: string[];
  seatFilter?: DiscoverFitSeatFilter;
  /** Howdy section site, e.g. College Station or Galveston (matches `sections.campus`). */
  sectionCampus?: string;
}

export async function getDiscoverFitMatches(
  termCode: string,
  courseKeys: string[],
  scheduleBlocks: DiscoverScheduleBlock[],
  filters?: DiscoverFitMatchFilters,
): Promise<DiscoverFitCourseMatch[]> {
  const attrs = (filters?.sectionAttributeDescs ?? []).map((a) => a.trim()).filter(Boolean);
  const campus = filters?.sectionCampus?.trim();
  const batchSize = 50; // Match the API's fit-sections request limit.
  const uniqueKeys = [...new Set(courseKeys)];
  const batches: string[][] = [];
  for (let i = 0; i < uniqueKeys.length; i += batchSize) {
    batches.push(uniqueKeys.slice(i, i + batchSize));
  }
  const matches = await Promise.all(
    batches.map(async (keys) => {
      const response = await trackedFetch(`${API_BASE_URL}/discover/${termCode}/fit-sections`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course_keys: keys,
          schedule_blocks: scheduleBlocks,
          seat_filter: filters?.seatFilter ?? "any",
          ...(campus ? { campus } : {}),
          ...(attrs.length > 0 ? { section_attribute_descs: attrs } : {}),
        }),
      });
      return handleResponse<DiscoverFitCourseMatch[]>(response);
    }),
  );
  return matches.flat();
}

export async function postDiscoverFitSectionAttributeOptions(
  termCode: string,
  courseKeys: string[],
): Promise<string[]> {
  const response = await trackedFetch(
    `${API_BASE_URL}/discover/${termCode}/fit-section-attribute-options`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ course_keys: courseKeys }),
    },
  );
  return handleResponse<string[]>(response);
}

export async function postDiscoverFitSectionCampusOptions(
  termCode: string,
  courseKeys: string[],
): Promise<string[]> {
  const response = await trackedFetch(
    `${API_BASE_URL}/discover/${termCode}/fit-section-campus-options`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ course_keys: courseKeys }),
    },
  );
  return handleResponse<string[]>(response);
}

export async function getCourseSectionsForTerm(
  termCode: string,
  courseId: string,
): Promise<CourseSection[]> {
  const response = await trackedFetch(
    `${API_BASE_URL}/sections/${termCode}/course/${courseId}`,
  );
  return handleResponse<CourseSection[]>(response);
}

// Course Professors for Term API
export async function getCourseProfessorsForTerm(
  termCode: string,
  courseId: string,
): Promise<CourseDetail["professors"]> {
  const response = await trackedFetch(
    `${API_BASE_URL}/sections/${termCode}/course/${courseId}/professors`,
  );
  return handleResponse<CourseDetail["professors"]>(response);
}

// Course Professors with Details for Term API
export async function getCourseProfessorsWithDetailsForTerm(
  termCode: string,
  courseId: string,
): Promise<CourseDetail["professors"]> {
  const response = await trackedFetch(
    `${API_BASE_URL}/sections/${termCode}/course/${courseId}/professors/details`,
  );
  const data = await handleResponse<{ professors: CourseDetail["professors"] }>(
    response,
  );
  return data.professors || [];
}

// User Features API

export interface ScheduleData {
  name: string;
  term_code: string;
  courses: string[]; // CRNs or IDs
}

export interface Schedule extends ScheduleData {
  id: string;
  created_at?: string;
  selected_courses?: any[];
}

export interface SignInMethodSummary {
  recipe: string;
  label: string;
  email?: string | null;
  provider?: string | null;
}

export interface AccountSummary {
  user_id: string;
  emails: string[];
  primary_email?: string | null;
  sign_in_methods: SignInMethodSummary[];
}

export async function getAccountSummary(): Promise<AccountSummary> {
  const response = await trackedFetch(`${API_BASE_URL}/users/me`, {
    headers: await authHeaders({ "Content-Type": "application/json" }),
  });
  return handleResponse<AccountSummary>(response);
}

/** Permanently deletes the signed-in account and everything stored for it. */
export async function deleteMyAccount(): Promise<void> {
  const response = await trackedFetch(`${API_BASE_URL}/users/me`, {
    method: "DELETE",
    headers: await authHeaders({ "Content-Type": "application/json" }),
  });
  await handleResponse<unknown>(response);
}

export async function saveSchedule(schedule: ScheduleData): Promise<void> {
  const response = await trackedFetch(`${API_BASE_URL}/users/schedules`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify(schedule),
  });
  return handleResponse<void>(response);
}

export async function getSchedules(): Promise<Schedule[]> {
  const response = await trackedFetch(`${API_BASE_URL}/users/schedules`, {
    headers: await authHeaders({ "Content-Type": "application/json" }),
  });
  return handleResponse<Schedule[]>(response);
}

export interface TrackedSection {
  id: string;
  user_id: string;
  section_id: string;
  term_code: string;
  status: string;
  created_at?: string;
}

export async function trackSection(
  sectionId: string,
  termCode: string,
): Promise<void> {
  const response = await trackedFetch(`${API_BASE_URL}/users/tracking`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({
      section_id: sectionId,
      term_code: termCode,
    }),
  });
  return handleResponse<void>(response);
}

export async function untrackSection(sectionId: string): Promise<void> {
  const response = await trackedFetch(
    `${API_BASE_URL}/users/tracking/${encodeURIComponent(sectionId)}`,
    {
      method: "DELETE",
      headers: await authHeaders({ "Content-Type": "application/json" }),
    },
  );
  // The backend answers 404 when the watch is already gone (removed in
  // another tab, in the extension, or by the expired-term purge). That is
  // the state the user asked for, so it counts as removed (G-050).
  if (response.status === 404) return;
  return handleResponse<void>(response);
}

export async function getTrackedSections(): Promise<TrackedSection[]> {
  const response = await trackedFetch(`${API_BASE_URL}/users/tracking`, {
    headers: await authHeaders({ "Content-Type": "application/json" }),
  });
  return handleResponse<TrackedSection[]>(response);
}

// Push Notification API - save subscription for test/section alerts
export async function savePushSubscription(subscription: {
  endpoint: string;
  keys?: { p256dh?: string; auth?: string };
  device_name?: string;
  user_agent?: string;
}): Promise<void> {
  const p256dh = subscription.keys?.p256dh ?? "";
  const authKey = subscription.keys?.auth ?? "";
  const response = await trackedFetch(`${API_BASE_URL}/users/push-subscription`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({
      endpoint: subscription.endpoint,
      p256dh,
      auth: authKey,
      device_name: subscription.device_name ?? null,
      user_agent: subscription.user_agent ?? null,
    }),
  });
  return handleResponse<void>(response);
}

/** Triggers a test push for the current user (requires auth). */
export async function sendTestNotification(): Promise<void> {
  const response = await trackedFetch(`${API_BASE_URL}/users/test-notification`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
  });
  return handleResponse<void>(response);
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const response = await trackedFetch(`${API_BASE_URL}/users/push-subscription`, {
    method: "DELETE",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ endpoint }),
  });
  return handleResponse<void>(response);
}

export interface PushSubscriptionDevice {
  id: string;
  endpoint: string;
  device_name?: string | null;
  user_agent?: string | null;
  created_at?: string | null;
  last_seen_at?: string | null;
}

export async function getPushSubscriptions(): Promise<PushSubscriptionDevice[]> {
  const response = await trackedFetch(`${API_BASE_URL}/users/push-subscriptions`, {
    headers: await authHeaders({ "Content-Type": "application/json" }),
  });
  return handleResponse<PushSubscriptionDevice[]>(response);
}

export async function subscribeToSectionPush(
  courseSectionId: string,
  subscription: PushSubscriptionJSON
): Promise<void> {
  const response = await trackedFetch(`${API_BASE_URL}/users/push/subscribe`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      course_section_id: courseSectionId,
      subscription: subscription,
    }),
  });
  return handleResponse<void>(response);
}

// ---------------------------------------------------------------------------
// Degree planner
// ---------------------------------------------------------------------------

/** One course from GET /courses/prereqs. Trees: see lib/planner/prereqs.ts. */
export interface CoursePrereqs {
  code: string;
  name: string | null;
  credits: number | null;
  prereqText: string | null;
  coreqText: string | null;
  prereqTree: import("./planner/prereqs").PrereqNode | null;
  coreqTree: import("./planner/prereqs").PrereqNode | null;
  /** "high" | "low" | null (not parsed). Low means "verify in the catalog". */
  confidence: string | null;
  crossListings: string[];
}

export interface PrereqGraph {
  courses: Record<string, CoursePrereqs>;
  missing: string[];
  truncated: boolean;
}

/**
 * Prereq trees for up to 100 courses (more are fetched in chunks). With
 * depth > 0 also returns the courses those trees reference, recursively.
 */
export async function getCoursePrereqs(codes: string[], depth = 0): Promise<PrereqGraph> {
  const unique = [...new Set(codes)];
  const merged: PrereqGraph = { courses: {}, missing: [], truncated: false };
  for (let i = 0; i < unique.length; i += 100) {
    const params = new URLSearchParams({
      codes: unique.slice(i, i + 100).join(","),
      depth: String(depth),
    });
    const response = await trackedFetch(`${API_BASE_URL}/courses/prereqs?${params}`);
    const part = await handleResponse<PrereqGraph>(response);
    Object.assign(merged.courses, part.courses);
    merged.missing.push(...part.missing);
    merged.truncated ||= part.truncated;
  }
  return merged;
}

export interface PlannerState {
  record: import("./planner/record").AcademicRecord | null;
  record_rev: number;
  plan: Record<string, unknown> | null;
  plan_rev: number;
}

/** A save lost a race with another device; `value`/`rev` are the server's copy. */
export class PlannerConflictError<T> extends Error {
  constructor(
    public readonly value: T,
    public readonly rev: number,
  ) {
    super("Changed on another device");
  }
}

export async function getPlannerState(): Promise<PlannerState> {
  const response = await trackedFetch(`${API_BASE_URL}/users/me/planner`, {
    headers: await authHeaders(),
  });
  return handleResponse<PlannerState>(response);
}

/** Save the record or plan if the server is still on `baseRev`; returns the new rev. */
export async function savePlannerDoc<T>(
  doc: "record" | "plan",
  value: T,
  baseRev: number,
): Promise<number> {
  const response = await trackedFetch(`${API_BASE_URL}/users/me/planner/${doc}`, {
    method: "PUT",
    headers: await authHeaders(),
    body: JSON.stringify({ [doc]: value, base_rev: baseRev }),
  });
  if (response.status === 409) {
    const body = await response.json();
    throw new PlannerConflictError<T>(body.detail.value as T, body.detail.rev as number);
  }
  const saved = await handleResponse<{ rev: number }>(response);
  return saved.rev;
}

// Discover lists for the degree planner's Find Courses view
export interface TermDepartment {
  code: string;
  name: string;
}

export async function getTermDepartments(termCode: string): Promise<TermDepartment[]> {
  const response = await trackedFetch(`${API_BASE_URL}/discover/${encodeURIComponent(termCode)}/departments`);
  return handleResponse<TermDepartment[]>(response);
}

/** Rows are one per course and professor, with an easiness score (0-100). */
export async function getDiscoverDeptCourses(
  termCode: string,
  dept: string,
  opts: { campus?: string; includeGraduate?: boolean } = {},
): Promise<import("./planner/find").DiscoverRow[]> {
  const params = new URLSearchParams();
  if (opts.campus) params.set("campus", opts.campus);
  params.set("include_graduate", String(opts.includeGraduate ?? false));
  const response = await trackedFetch(
    `${API_BASE_URL}/discover/${encodeURIComponent(termCode)}/${encodeURIComponent(dept)}?${params}`,
  );
  return handleResponse(response);
}

/**
 * GPA boosters: undergraduate courses from any department offered in a term
 * whose recent average GPA is high. Same row shape as a department's list.
 */
export async function getDiscoverGpaBoosters(
  termCode: string,
  opts: { campus?: string } = {},
): Promise<import("./planner/find").DiscoverRow[]> {
  const params = new URLSearchParams();
  if (opts.campus) params.set("campus", opts.campus);
  const response = await trackedFetch(
    `${API_BASE_URL}/discover/${encodeURIComponent(termCode)}/gpa-boosters${params.size ? `?${params}` : ""}`,
  );
  return handleResponse(response);
}

/**
 * Every professor teaching these courses in a term, one row per course and
 * professor with that professor's easiness. Keys are "DEPT-NUMBER".
 */
export async function getDiscoverCourseProfessors(
  termCode: string,
  courseKeys: string[],
  opts: { campus?: string } = {},
): Promise<import("./planner/find").DiscoverRow[]> {
  const response = await trackedFetch(
    `${API_BASE_URL}/discover/${encodeURIComponent(termCode)}/course-professors`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course_keys: courseKeys,
        ...(opts.campus ? { campus: opts.campus } : {}),
      }),
    },
  );
  return handleResponse(response);
}

export async function getDiscoverUccCourses(
  termCode: string,
  opts: { campus?: string } = {},
): Promise<{ category: string; courses: import("./planner/find").DiscoverRow[] }[]> {
  const params = new URLSearchParams();
  if (opts.campus) params.set("campus", opts.campus);
  const response = await trackedFetch(
    `${API_BASE_URL}/discover/${encodeURIComponent(termCode)}/ucc${params.size ? `?${params}` : ""}`,
  );
  return handleResponse(response);
}

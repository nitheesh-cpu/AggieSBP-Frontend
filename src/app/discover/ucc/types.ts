// Shapes of the UCC discover endpoints. Shared by the server page and the
// client page (type-only, so nothing server-side reaches the browser).
export interface UccProfessor {
  id: string;
  firstName: string;
  lastName: string;
  avgRating: number;
  avgDifficulty: number;
  totalRatings: number;
  tags: string[];
  avgGpa: number | null;
  percentAB: number | null;
  gpaStudentCount: number | null;
}

export interface UccCourse {
  dept: string;
  courseNumber: string;
  courseTitle: string;
  credits: string;
  professor?: UccProfessor;
  easinessScore: number;
  confidenceScore: number;
}

export interface UccCategory {
  category: string;
  courses: UccCourse[];
}

export interface UccFilterOptions {
  campuses: string[];
  sectionTypes: string[];
}

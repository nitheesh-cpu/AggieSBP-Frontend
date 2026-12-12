/**
 * A professor's course list comes partly from RateMyProfessors, where students
 * type the course by hand: "CALCULUS", "M152", "MAH151". Only real TAMU codes
 * (four-letter subject, three digits, optional letter) can be looked up in the
 * sections API; anything else gets a 400 there. See G-049.
 */
const SECTIONS_COURSE_ID = /^[A-Z]{4}\d{3}[A-Z]?$/;

/** "math 152" -> "MATH152"; null when the text is not a course code. */
export function toSectionsCourseId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const id = raw.replace(/\s+/g, "").toUpperCase();
  return SECTIONS_COURSE_ID.test(id) ? id : null;
}

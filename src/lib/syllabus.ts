const SIMPLE_SYLLABUS_HOST = "tamu.simplesyllabus.com";
const CRN_RE = /^\d{5}$/;
const TERM_CODE_RE = /^\d{5,6}$/;

/**
 * Returns a safe SimpleSyllabus URL for a section.
 *
 * Prefers the backend-provided URL only when it is an HTTPS link on
 * `tamu.simplesyllabus.com` (so stale cached Compass links from older
 * backends are ignored), and otherwise constructs the redirect URL
 * from a valid 5-digit CRN and 5-6 digit term code.
 */
export function getSyllabusUrl(section: {
  syllabusUrl?: string | null;
  crn?: string | null;
  termCode?: string | null;
}): string | null {
  const rawUrl = section.syllabusUrl?.trim();
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (
        parsed.protocol === "https:" &&
        parsed.hostname.toLowerCase() === SIMPLE_SYLLABUS_HOST
      ) {
        return rawUrl;
      }
    } catch {
      // Fall through to CRN + termCode construction.
    }
  }

  const crn = section.crn?.trim();
  const termCode = section.termCode?.trim();
  if (crn && termCode && CRN_RE.test(crn) && TERM_CODE_RE.test(termCode)) {
    return `https://${SIMPLE_SYLLABUS_HOST}/ui/syllabus-redirect?type=html&attribute[4]=${crn}.${termCode}`;
  }

  return null;
}

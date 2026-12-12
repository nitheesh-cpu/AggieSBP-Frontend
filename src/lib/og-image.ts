/**
 * The site-wide social preview (src/app/opengraph-image.tsx). Next only adds a
 * file-based image to the segment that holds the file, and a page that sets its
 * own `openGraph` replaces the parent's object, images included. Pages with
 * their own `openGraph` spread this in so shared links still show the image.
 */
export const DEFAULT_OG_IMAGES = [
  {
    url: "/opengraph-image",
    width: 1200,
    height: 630,
    alt: "Aggie Schedule Builder Plus: grades, professor ratings and seat alerts for Texas A&M",
  },
];

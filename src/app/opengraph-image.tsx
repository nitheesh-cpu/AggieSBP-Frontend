import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Default social preview for every page without its own image. Generated once
// at build time (no request-time APIs, so Next prerenders it).
export const alt =
  "Aggie Schedule Builder Plus: grades, professor ratings and seat alerts for Texas A&M";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Not a page, so raw brand hex is fine here (ImageResponse has no CSS tokens).
const MAROON = "#500000";
const GOLD = "#FFCF3F";

export default async function Image() {
  const reveille = await readFile(join(process.cwd(), "public", "pixel-reveille.png"));
  const reveilleSrc = `data:image/png;base64,${reveille.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: MAROON,
          color: "#ffffff",
          borderBottom: `16px solid ${GOLD}`,
          padding: "72px 80px 56px",
        }}
      >
        <div style={{ display: "flex", flex: 1, alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div
              style={{
                display: "flex",
                width: 96,
                height: 10,
                background: GOLD,
                marginBottom: 36,
              }}
            />
            <div
              style={{
                display: "flex",
                fontSize: 84,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: -2,
              }}
            >
              Aggie Schedule Builder Plus
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 38,
                lineHeight: 1.3,
                marginTop: 32,
                color: GOLD,
                maxWidth: 720,
              }}
            >
              Grades, professor ratings and seat alerts for Texas A&M
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={reveilleSrc}
            width={260}
            height={260}
            alt=""
            style={{ marginLeft: 40, objectFit: "contain" }}
          />
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#ffffffcc" }}>
          Unofficial companion · aggiesbp.com
        </div>
      </div>
    ),
    { ...size },
  );
}

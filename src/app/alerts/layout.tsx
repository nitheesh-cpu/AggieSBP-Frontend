import type { Metadata } from "next";
import { faqJsonLd, jsonLdString, SEAT_ALERT_FAQ } from "@/lib/answer-content";

export const metadata: Metadata = {
  title: "Class Seat Alerts for Texas A&M – AggieSB+",
  description:
    "Get notified the moment a seat opens in a full Texas A&M class. Watch the exact section you need and AggieSB+ sends a phone or browser notification when it opens.",
};

// The page shows the same questions (SEAT_ALERT_FAQ); markup must match visible text.
export default function AlertsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(faqJsonLd(SEAT_ALERT_FAQ)) }}
      />
      {children}
    </>
  );
}

"use client";

import { Progress } from "@/components/ui/progress";
import { AdminError, StatusBadge } from "@/components/admin/admin-ui";
import type { DataFreshness, GpaRun } from "@/lib/admin-api";
import { DashboardTime, errorMessage, panel, panelHeading, reviewDate, updateDate } from "./shared";

const ACTIVE = ["selecting", "fetching", "cooldown", "finalizing"];

function Gpa({ result }: { result?: PromiseSettledResult<GpaRun | null> }) {
  const run = result?.status === "fulfilled" ? result.value : null;
  if (result?.status === "rejected") {
    return (
      <div className="px-4 py-2.5">
        <AdminError message={errorMessage(result, "Could not load GPA progress.")} />
      </div>
    );
  }
  if (!run) {
    return (
      <p className="px-4 py-2.5 text-sm text-text-muted">
        {result ? "No GPA run has reported progress yet." : "Checking GPA progress…"}
      </p>
    );
  }
  const active = ACTIVE.includes(run.status);
  return (
    <div className="space-y-2 px-4 py-2.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium text-text-heading">GPA upsert</span>
        <StatusBadge status={run.status} />
      </div>
      {active && run.totalCourses !== null && run.totalCourses > 0 && (
        <>
          <p className="text-text-body">
            {run.attemptedCourses.toLocaleString()} of {run.totalCourses.toLocaleString()} courses attempted
          </p>
          <Progress
            aria-label="GPA courses attempted"
            value={Math.min(100, (run.attemptedCourses / run.totalCourses) * 100)}
          />
        </>
      )}
      {run.status === "selecting" && <p className="text-text-body">Finding courses to refresh…</p>}
      {run.status === "cooldown" && run.retryAt && (
        <p className="text-text-body">
          Rate limited by anex.us. Retry at <DashboardTime value={run.retryAt} />.
        </p>
      )}
      {run.status === "stale" && <p className="text-text-body">No progress update in the last five minutes.</p>}
      <p className="text-xs text-text-muted">
        {run.recordsWritten.toLocaleString()} records upserted
        {run.failedCourses > 0 && ` · ${run.failedCourses.toLocaleString()} courses failed`}
        {" · started "}
        <DashboardTime value={run.startedAt} />
        {" · updated "}
        <DashboardTime value={run.updatedAt} />
      </p>
    </div>
  );
}

export function DataPanel({
  freshness,
  gpa,
}: {
  freshness?: PromiseSettledResult<DataFreshness>;
  gpa?: PromiseSettledResult<GpaRun | null>;
}) {
  const dates = freshness?.status === "fulfilled" ? freshness.value : undefined;
  return (
    <section id="data" className={`${panel} scroll-mt-4`} aria-labelledby="data-heading">
      <h2 id="data-heading" className={`${panelHeading} px-4 py-3`}>
        Data
      </h2>
      <div className="divide-y divide-border border-t border-border">
        {dates ? (
          <dl className="grid sm:grid-cols-3">
            {(
              [
                ["Courses", dates.coursesUpdatedAt, updateDate],
                ["Sections", dates.sectionsUpdatedAt, updateDate],
                ["Newest review", dates.newestReviewAt, reviewDate],
              ] as const
            ).map(([label, value, format]) => (
              <div key={label} className="min-w-0 px-4 py-2.5 text-sm">
                <dt className="text-text-body">{label}</dt>
                <dd className="text-xs text-text-muted">
                  {value ? <DashboardTime value={value} format={format} /> : "No date recorded"}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="px-4 py-2.5 text-sm text-text-muted">
            {freshness ? "Dataset timestamps unavailable." : "Checking dataset timestamps…"}
          </p>
        )}
        <Gpa result={gpa} />
      </div>
    </section>
  );
}

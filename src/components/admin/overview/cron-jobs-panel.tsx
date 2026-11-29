"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { AdminError, StatusBadge } from "@/components/admin/admin-ui";
import type { CronJob, CronMonitor, CronOverview, GpaRun, MonitorResponse } from "@/lib/admin-api";
import { missedRun } from "@/lib/cron-jobs";
import { describeCron, parseCron } from "@/lib/cron-schedule";
import { DashboardTime, RelativeTime, duration, errorMessage, panel, panelHeading } from "./shared";

const columns = "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,0.8fr)]";

interface Row {
  id: string;
  label: string;
  scheduleText: string;
  schedule: string | null;
  nextRunAt: string | null;
  job: CronJob | null;
  monitor: CronMonitor | null;
  note: string | null;
}

interface LastRun {
  status: string | null;
  at: string | null;
  seconds: number | null;
}

function lastRun(row: Row, gpa: GpaRun | null | undefined, now: number, live: boolean): LastRun {
  const { job, monitor } = row;
  if (job?.gpa && gpa) return { status: gpa.status, at: gpa.updatedAt, seconds: null };
  const run = job?.run;
  if (run) {
    if (run.interrupted) return { status: "interrupted", at: run.startedAt, seconds: null };
    if (run.running) return { status: "running", at: run.startedAt, seconds: null };
    if (job && missedRun(job, now)) return { status: "missed", at: run.startedAt, seconds: run.durationSeconds };
    if (run.exitCode === null) return { status: null, at: run.startedAt, seconds: run.durationSeconds };
    return {
      status: run.exitCode === 0 ? "ok" : `exit ${run.exitCode}`,
      at: run.endedAt ?? run.startedAt,
      seconds: run.durationSeconds,
    };
  }
  if (monitor) {
    return { status: live ? monitor.status : "stale", at: monitor.lastActivityAt, seconds: monitor.lastDurationSeconds };
  }
  return { status: null, at: null, seconds: null };
}

function needsAttention(last: LastRun): boolean {
  const s = last.status ?? "";
  return s.startsWith("exit") || ["failing", "failed", "missed", "interrupted", "stale", "unknown", "unavailable", "completed_with_errors"].includes(s);
}

function buildRows(cron: CronOverview | null | undefined, monitors: CronMonitor[]): Row[] {
  const byKey = new Map(monitors.map((monitor) => [monitor.key, monitor]));
  const used = new Set<string>();
  const rows: Row[] = (cron?.jobs ?? []).map((job) => {
    const monitor = job.cronitorKey ? byKey.get(job.cronitorKey) ?? null : null;
    if (monitor) used.add(monitor.key);
    return {
      id: job.id,
      label: job.label,
      scheduleText: job.scheduleText,
      schedule: job.schedule,
      nextRunAt: job.nextRunAt ?? monitor?.nextExpectedAt ?? null,
      job,
      monitor,
      note:
        job.source === "recorder"
          ? "From the run recorder only (not in opc's crontab, e.g. a root job)."
          : job.source === "autodeploy"
            ? "Runs from root's crontab; its state is the Deploys panel."
            : null,
    };
  });
  for (const monitor of monitors) {
    if (used.has(monitor.key)) continue;
    const parsed = monitor.schedule ? parseCron(monitor.schedule) : null;
    rows.push({
      id: `cronitor-${monitor.key}`,
      label: monitor.name,
      scheduleText: parsed ? describeCron(parsed) : (monitor.schedule ?? "Schedule unknown"),
      schedule: monitor.schedule,
      nextRunAt: monitor.nextExpectedAt,
      job: null,
      monitor,
      note: cron ? "In Cronitor, but no crontab line names this monitor key." : null,
    });
  }
  return rows;
}

function RunList({ runs }: { runs: { startedAt: string | null; endedAt: string | null; durationSeconds: number | null; exitCode?: number | null }[] }) {
  if (runs.length === 0) return <p className="text-xs text-text-muted">No recent runs reported.</p>;
  return (
    <ul className="space-y-0.5 text-xs text-text-muted">
      {runs.map((run, index) => (
        <li key={`${run.startedAt}-${index}`} className="flex flex-wrap gap-x-2">
          <DashboardTime value={run.startedAt} />
          <span>
            {run.endedAt ? (duration(run.durationSeconds) ?? "finished") : "no completion reported"}
          </span>
          {run.exitCode !== undefined && run.exitCode !== null && (
            <span className={run.exitCode === 0 ? "" : "text-red-700 dark:text-red-300"}>
              {run.exitCode === 0 ? "ok" : `exit ${run.exitCode}`}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function JobRow({ row, last, now }: { row: Row; last: LastRun; now: number }) {
  const { job, monitor } = row;
  const runs = job?.run?.runs.length ? job.run.runs : (monitor?.recentRuns ?? []);
  return (
    <li id={`job-${row.id}`} className="scroll-mt-4">
      <details className="group">
        <summary
          className={`grid cursor-pointer list-none grid-cols-2 items-start gap-x-3 lg:items-center gap-y-1.5 px-4 py-2.5 text-sm transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden ${columns}`}
        >
          <span className="col-span-2 flex min-w-0 items-center gap-2 font-medium text-text-heading lg:col-span-1">
            <ChevronDown
              aria-hidden="true"
              className="size-3.5 shrink-0 -rotate-90 text-text-muted transition-transform group-open:rotate-0 motion-reduce:transition-none"
            />
            <span className="min-w-0 break-words">{row.label}</span>
            {monitor && (
              <span className="shrink-0 rounded border border-border px-1 text-xs font-normal text-text-muted">
                Cronitor
              </span>
            )}
          </span>
          <span className="min-w-0 text-text-body" title={row.schedule ?? undefined}>
            <span className="block text-xs text-text-muted lg:sr-only">Schedule</span>
            {row.scheduleText}
          </span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-text-body">
            <span className="block w-full text-xs text-text-muted lg:sr-only">Last run</span>
            {last.at ? <RelativeTime value={last.at} now={now} /> : <span className="text-text-muted">No run recorded</span>}
            {last.status && <StatusBadge status={last.status} />}
            {duration(last.seconds) && <span className="text-xs text-text-muted">{duration(last.seconds)}</span>}
          </span>
          <span className="min-w-0 text-text-body">
            <span className="block text-xs text-text-muted lg:sr-only">Next run</span>
            {row.nextRunAt ? <RelativeTime value={row.nextRunAt} now={now} /> : "—"}
          </span>
        </summary>
        <div className="space-y-2.5 border-t border-border bg-raised/40 px-4 py-3 text-xs sm:pl-10">
          {row.note && <p className="text-text-muted">{row.note}</p>}
          {job?.command && (
            <p className="font-mono break-all text-text-body">
              <span className="sr-only">Command: </span>
              {job.command}
            </p>
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-text-muted">
            <span>
              {row.schedule && <span className="font-mono">{row.schedule}</span>}
              {row.nextRunAt && (
                <>
                  {row.schedule && " · "}next <DashboardTime value={row.nextRunAt} />
                </>
              )}
            </span>
            {monitor?.url.startsWith("https://cronitor.io/") && (
              <a
                href={monitor.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-text-heading underline-offset-4 hover:underline"
              >
                Open in Cronitor <ExternalLink aria-hidden="true" className="size-3" />
              </a>
            )}
          </div>
          {!job?.run && !monitor && (
            <p className="text-text-muted">
              Nothing reports this job&apos;s runs yet. Wrap its crontab line with cron-run to record them.
            </p>
          )}
          {(job?.run || monitor) && job?.source !== "autodeploy" && (
            <>
              <p className="font-medium text-text-heading">Recent runs</p>
              <RunList runs={runs} />
            </>
          )}
          {job?.run && job.run.outputTail.length > 0 && (
            <>
              <p className="font-medium text-text-heading">Output (last lines)</p>
              <pre className="max-h-64 overflow-auto rounded-lg border border-border bg-card p-2.5 font-mono leading-relaxed whitespace-pre-wrap break-words text-text-body">
                {job.run.outputTail.join("\n")}
              </pre>
            </>
          )}
        </div>
      </details>
    </li>
  );
}

export function CronJobsPanel({
  cron,
  monitorResult,
  gpa,
  siteFailed,
  now,
}: {
  cron: CronOverview | null | undefined;
  monitorResult?: PromiseSettledResult<MonitorResponse>;
  gpa: GpaRun | null | undefined;
  siteFailed: boolean;
  now: number;
}) {
  const monitors = monitorResult?.status === "fulfilled" ? monitorResult.value : undefined;
  const live = monitors?.status === "ok";
  const rows = buildRows(cron, monitors?.monitors ?? [])
    .map((row) => ({ row, last: lastRun(row, gpa, now, live) }))
    .sort((a, b) => {
      const attention = Number(needsAttention(b.last)) - Number(needsAttention(a.last));
      if (attention) return attention;
      const next = (row: Row) => (row.nextRunAt ? Date.parse(row.nextRunAt) : Infinity);
      return next(a.row) - next(b.row);
    });
  const loading = cron === undefined && !monitorResult;

  return (
    <section id="jobs" className={`${panel} scroll-mt-4`} aria-labelledby="jobs-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
        <h2 id="jobs-heading" className={panelHeading}>
          Scheduled jobs{rows.length > 0 && <span className="font-normal text-text-muted"> ({rows.length})</span>}
        </h2>
        <span className="text-xs text-text-muted">
          {cron?.timeZone && <>Schedules in {cron.timeZone}</>}
          {cron?.timeZone && monitors?.fetchedAt && " · "}
          {monitors?.fetchedAt && (
            <>
              Cronitor <DashboardTime value={monitors.fetchedAt} />
            </>
          )}
        </span>
      </div>

      {cron?.error && (
        <p className="mx-4 mb-3 rounded-lg border border-amber-500/40 px-3 py-2 text-sm text-text-body">
          {cron.error} Jobs below come from the run recorder and Cronitor only.
        </p>
      )}
      {cron === null && !siteFailed && (
        <p className="mx-4 mb-3 text-xs text-text-muted">
          The crontab is only readable on the server. Showing Cronitor monitors.
        </p>
      )}
      {monitorResult?.status === "rejected" && (
        <div className="px-4 pb-3">
          <AdminError message={errorMessage(monitorResult, "Could not load Cronitor.")} />
        </div>
      )}
      {monitors && !live && (
        <p role="status" className="mx-4 mb-3 flex flex-wrap items-center gap-2 text-xs text-text-muted">
          <StatusBadge status={monitors.status} />
          {monitors.message || "Live Cronitor data is unavailable."}
        </p>
      )}

      {loading ? (
        <p className="px-4 pb-4 text-sm text-text-muted">Loading jobs…</p>
      ) : rows.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-text-muted">No scheduled jobs found.</p>
      ) : (
        <>
          <div
            aria-hidden="true"
            className={`hidden gap-3 border-y border-border bg-raised px-4 py-2 text-xs font-medium text-text-muted lg:grid ${columns}`}
          >
            <span className="pl-5.5">Job</span>
            <span>Schedule</span>
            <span>Last run</span>
            <span>Next run</span>
          </div>
          <ul className="divide-y divide-border border-t border-border lg:border-t-0">
            {rows.map(({ row, last }) => (
              <JobRow key={row.id} row={row} last={last} now={now} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

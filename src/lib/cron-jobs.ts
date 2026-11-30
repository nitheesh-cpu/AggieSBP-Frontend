/**
 * The admin Overview's list of every scheduled job on the VM: opc's crontab
 * joined with the run recorder's status files (tools/cron/cron-run.sh) and
 * the autodeploy job from root's crontab. Built on the server by the
 * site-status route; the page joins Cronitor by `cronitorKey`.
 *
 * Kept free of Next and `@/` imports so `node --test` can load it.
 */
import type { AutodeployStatus } from "./autodeploy-status.ts";
import type { CronRun, CronRunStatus } from "./cron-run-status.ts";
import type { CrontabEntry } from "./crontab.ts";
import { describeCron, nextRun, parseCron, previousRun } from "./cron-schedule.ts";

export interface CronJobRun extends CronRun {
  running: boolean;
  /** Marked running, but its process is gone (killed, or the VM rebooted). */
  interrupted: boolean;
  runs: CronRun[];
  outputTail: string[];
}

export interface CronJob {
  id: string;
  label: string;
  /** As written ("30 2 * * *", "@reboot"); null when unknown. */
  schedule: string | null;
  scheduleText: string;
  nextRunAt: string | null;
  previousRunAt: string | null;
  command: string | null;
  /** Where the job was found: opc's crontab, a recorder file only (root jobs), or autodeploy's status. */
  source: "crontab" | "recorder" | "autodeploy";
  cronitorKey: string | null;
  gpa: boolean;
  /** Null when nothing has reported a run (no recorder on the line yet). */
  run: CronJobRun | null;
}

export interface CronOverview {
  /** The VM's time zone; schedules are in it. */
  timeZone: string;
  jobs: CronJob[];
  /** Why the crontab could not be read; the recorder files still show. */
  error: string | null;
}

export const AUTODEPLOY_SCHEDULE = "*/5 * * * *";

function timing(schedule: string | null, now: Date) {
  if (!schedule) return { scheduleText: "Schedule unknown", nextRunAt: null, previousRunAt: null };
  if (schedule.toLowerCase() === "@reboot") {
    return { scheduleText: "At boot", nextRunAt: null, previousRunAt: null };
  }
  const parsed = parseCron(schedule);
  if (!parsed) return { scheduleText: schedule, nextRunAt: null, previousRunAt: null };
  return {
    scheduleText: describeCron(parsed),
    nextRunAt: nextRun(parsed, now)?.toISOString() ?? null,
    previousRunAt: previousRun(parsed, now)?.toISOString() ?? null,
  };
}

function fromRecorder(status: CronRunStatus, isAlive: (pid: number) => boolean): CronJobRun {
  return {
    startedAt: status.startedAt,
    endedAt: status.endedAt,
    exitCode: status.exitCode,
    durationSeconds: status.durationSeconds,
    running: status.running,
    interrupted: status.running && status.pid !== null && !isAlive(status.pid),
    runs: status.runs,
    outputTail: status.outputTail,
  };
}

const labelFrom = (name: string) => {
  const words = name.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export function buildCronJobs({
  entries,
  recorders,
  autodeploy,
  now,
  isAlive,
}: {
  entries: CrontabEntry[];
  recorders: CronRunStatus[];
  autodeploy: AutodeployStatus | null;
  now: Date;
  isAlive: (pid: number) => boolean;
}): CronJob[] {
  const byName = new Map(recorders.map((status) => [status.name, status]));
  const used = new Set<string>();
  // Autodeploy reports through its own status file, not the recorder.
  const autodeployRun: CronJobRun | null = autodeploy
    ? {
        startedAt: autodeploy.checkedAt,
        endedAt: autodeploy.checkedAt,
        exitCode: null,
        durationSeconds: null,
        running: false,
        interrupted: false,
        runs: [],
        outputTail: [],
      }
    : null;
  const jobs: CronJob[] = entries.map((entry) => {
    const status = entry.recorderName ? byName.get(entry.recorderName) : undefined;
    if (status) used.add(status.name);
    const isAutodeploy = entry.name === "aggiesbp-autodeploy" && autodeployRun !== null;
    return {
      id: entry.name,
      label: entry.label,
      schedule: entry.schedule,
      ...timing(entry.schedule, now),
      command: entry.command,
      source: isAutodeploy ? "autodeploy" : "crontab",
      cronitorKey: entry.cronitorKey,
      gpa: entry.gpa,
      run: status ? fromRecorder(status, isAlive) : isAutodeploy ? autodeployRun : null,
    };
  });

  const ids = new Set(jobs.map((job) => job.id));
  for (const status of recorders) {
    if (used.has(status.name) || ids.has(status.name)) continue;
    ids.add(status.name);
    jobs.push({
      id: status.name,
      label: labelFrom(status.name),
      schedule: status.schedule,
      ...timing(status.schedule, now),
      command: null,
      source: "recorder",
      cronitorKey: null,
      gpa: false,
      run: fromRecorder(status, isAlive),
    });
  }

  if (autodeployRun && !jobs.some((job) => job.id === "aggiesbp-autodeploy")) {
    jobs.push({
      id: "aggiesbp-autodeploy",
      label: "Autodeploy",
      schedule: AUTODEPLOY_SCHEDULE,
      ...timing(AUTODEPLOY_SCHEDULE, now),
      command: "~/bin/aggiesbp-autodeploy.sh (root crontab)",
      source: "autodeploy",
      cronitorKey: null,
      gpa: false,
      run: autodeployRun,
    });
  }
  return jobs;
}

/** Grace before a job counts as having missed its run (cron start-up, a slow previous run). */
export const MISSED_GRACE_MS = 10 * 60 * 1000;

/** True when the job should have started since its last recorded start. */
export function missedRun(job: CronJob, now = Date.now()): boolean {
  if (!job.run || job.run.running || !job.previousRunAt || !job.run.startedAt) return false;
  const due = Date.parse(job.previousRunAt);
  if (now - due < MISSED_GRACE_MS) return false;
  return Date.parse(job.run.startedAt) < due - MISSED_GRACE_MS;
}

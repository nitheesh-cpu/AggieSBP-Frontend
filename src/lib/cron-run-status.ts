/**
 * Reads the status files the VM's run recorder writes for each cron job
 * (parent repo tools/cron/cron-run.sh): ~/.local/state/aggiesbp-cron/<name>.json.
 * The files are untrusted input: every field is checked and trimmed, and
 * anything unexpected becomes null.
 *
 * Kept free of Next and `@/` imports so `node --test` can load it.
 */

export const MAX_RUN_STATUS_BYTES = 32 * 1024;
const NAME = /^[a-z0-9][a-z0-9-]{0,39}$/;

export interface CronRun {
  startedAt: string | null;
  endedAt: string | null;
  exitCode: number | null;
  durationSeconds: number | null;
}

export interface CronRunStatus extends CronRun {
  name: string;
  /** Only for jobs outside opc's crontab (root jobs pass --schedule). */
  schedule: string | null;
  running: boolean;
  pid: number | null;
  /** Finished runs, newest first. */
  runs: CronRun[];
  outputTail: string[];
}

function iso(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

function int(value: unknown, min: number, max: number): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max ? value : null;
}

function seconds(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value < 1e7 ? value : null;
}

function run(value: unknown): CronRun | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const startedAt = iso(raw.startedAt);
  if (!startedAt) return null;
  return {
    startedAt,
    endedAt: iso(raw.endedAt),
    exitCode: int(raw.exitCode, 0, 255),
    durationSeconds: seconds(raw.durationSeconds),
  };
}

/** Parses one file's text; null when it is broken, too big or not a run status. */
export function parseCronRunStatus(text: string): CronRunStatus | null {
  if (text.length > MAX_RUN_STATUS_BYTES) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const data = raw as Record<string, unknown>;
  if (typeof data.name !== "string" || !NAME.test(data.name)) return null;
  const running = data.running === true;
  return {
    name: data.name,
    schedule:
      typeof data.schedule === "string" && data.schedule.length <= 80 && /^[@\w*/,\- ]+$/.test(data.schedule)
        ? data.schedule.trim()
        : null,
    running,
    pid: running ? int(data.pid, 1, 2 ** 31) : null,
    startedAt: iso(data.startedAt),
    endedAt: running ? null : iso(data.endedAt),
    exitCode: running ? null : int(data.exitCode, 0, 255),
    durationSeconds: running ? null : seconds(data.durationSeconds),
    runs: (Array.isArray(data.runs) ? data.runs : [])
      .slice(0, 10)
      .map(run)
      .filter((r): r is CronRun => r !== null),
    outputTail: (Array.isArray(data.outputTail) ? data.outputTail : [])
      .filter((line): line is string => typeof line === "string")
      .slice(-40)
      .map((line) => line.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").slice(0, 300)),
  };
}

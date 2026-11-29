/**
 * Reads the status file the VM's autodeploy script writes after every run
 * (parent repo tools/deploy/aggiesbp-autodeploy.sh, D-024) for the admin
 * Server panel. The file is untrusted input: every field is checked and
 * trimmed, and anything unexpected becomes null.
 *
 * Kept free of Next and `@/` imports so `node --test` can load it.
 */

export const AUTODEPLOY_STATES = [
  "up_to_date",
  "deployed",
  "waiting_ci",
  "waiting_api",
  "ci_failed",
  "held",
  "needs_attention",
  "failed",
  "unreachable",
] as const;
export type AutodeployState = (typeof AUTODEPLOY_STATES)[number] | "unknown";

export interface AutodeploySide {
  state: AutodeployState;
  /** Commit running now (short sha). */
  live: string | null;
  /** Commit the state is about, e.g. the one waiting on CI. */
  commit: string | null;
  message: string | null;
  /** When the side entered this state. */
  since: string | null;
  lastDeploy: { commit: string; at: string } | null;
  /** Subject of the live commit. Null in files written before 2026-11-29. */
  liveSubject: string | null;
  /** CI result for `commit` this run; null when CI was not checked. */
  ci: CiState | null;
  /** Commits newer than live, newest first (at most 10). */
  pending: PendingCommit[];
  /** All commits newer than live; may be more than `pending` holds. */
  pendingTotal: number;
}

export const CI_STATES = ["success", "pending", "failure", "unknown"] as const;
export type CiState = (typeof CI_STATES)[number];

export interface PendingCommit {
  sha: string;
  subject: string | null;
}

export const HISTORY_STATES = ["deployed", "failed", "needs_attention"] as const;
export interface DeployHistoryEntry {
  side: "frontend" | "backend";
  commit: string;
  subject: string | null;
  state: (typeof HISTORY_STATES)[number];
  at: string;
  message: string | null;
}

export interface AutodeployStatus {
  checkedAt: string;
  /** No run for STALE_AFTER_MS: the cron job or the VM may be down. */
  stale: boolean;
  paused: boolean;
  frontend: AutodeploySide | null;
  backend: AutodeploySide | null;
  /** Deploys, failures and rollbacks, newest first (at most 20). */
  history: DeployHistoryEntry[];
}

/** Cron runs every 5 minutes and a frontend build holds the lock for ~2. */
export const STALE_AFTER_MS = 15 * 60 * 1000;
export const MAX_STATUS_BYTES = 16 * 1024;

const SHA = /^[0-9a-f]{7,40}$/;

function isoOrNull(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 40) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

function shaOrNull(value: unknown): string | null {
  return typeof value === "string" && SHA.test(value) ? value.slice(0, 7) : null;
}

function textOrNull(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return text ? text.slice(0, max) : null;
}

function side(value: unknown): AutodeploySide | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const state = AUTODEPLOY_STATES.find((s) => s === raw.state) ?? "unknown";
  const deploy = raw.lastDeploy as Record<string, unknown> | null | undefined;
  const deployCommit = shaOrNull(deploy?.commit);
  const deployAt = isoOrNull(deploy?.at);
  const pending = (Array.isArray(raw.pending) ? raw.pending : [])
    .slice(0, 10)
    .map((item: unknown) => {
      const entry = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const sha = shaOrNull(entry.sha);
      return sha ? { sha, subject: textOrNull(entry.subject, 200) } : null;
    })
    .filter((item): item is PendingCommit => item !== null);
  const total = raw.pendingTotal;
  return {
    state,
    live: shaOrNull(raw.live),
    commit: shaOrNull(raw.commit),
    message: textOrNull(raw.message, 500),
    since: isoOrNull(raw.since),
    lastDeploy: deployCommit && deployAt ? { commit: deployCommit, at: deployAt } : null,
    liveSubject: textOrNull(raw.liveSubject, 200),
    ci: CI_STATES.find((s) => s === raw.ci) ?? null,
    pending,
    pendingTotal:
      typeof total === "number" && Number.isInteger(total) && total >= pending.length && total < 100_000
        ? total
        : pending.length,
  };
}

function history(value: unknown): DeployHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 20)
    .map((item: unknown): DeployHistoryEntry | null => {
      if (!item || typeof item !== "object") return null;
      const raw = item as Record<string, unknown>;
      const commit = shaOrNull(raw.commit);
      const at = isoOrNull(raw.at);
      const state = HISTORY_STATES.find((s) => s === raw.state);
      if ((raw.side !== "frontend" && raw.side !== "backend") || !commit || !at || !state) return null;
      return {
        side: raw.side,
        commit,
        subject: textOrNull(raw.subject, 200),
        state,
        at,
        message: textOrNull(raw.message, 500),
      };
    })
    .filter((item): item is DeployHistoryEntry => item !== null);
}

/** Parses the file's text; null when it is missing, too big or not a status. */
export function parseAutodeployStatus(text: string, now = Date.now()): AutodeployStatus | null {
  if (text.length > MAX_STATUS_BYTES) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const data = raw as Record<string, unknown>;
  const checkedAt = isoOrNull(data.checkedAt);
  if (!checkedAt) return null;
  return {
    checkedAt,
    stale: now - Date.parse(checkedAt) > STALE_AFTER_MS,
    paused: data.paused === true,
    frontend: side(data.frontend),
    backend: side(data.backend),
    history: history(data.history),
  };
}

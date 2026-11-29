"use client";

import { timestamp } from "@/components/admin/admin-ui";

export const panel = "min-w-0 rounded-xl border border-border bg-card";
export const panelHeading = "text-base font-semibold text-text-heading";

export const shortDate = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
export const updateDate = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});
export const reviewDate = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function DashboardTime({
  value,
  format = shortDate,
}: {
  value: string | null | undefined;
  format?: Intl.DateTimeFormat;
}) {
  if (!value || Number.isNaN(Date.parse(value))) return "—";
  return (
    <time
      dateTime={value}
      title={format !== reviewDate ? timestamp(value) : undefined}
    >
      {format.format(new Date(value))}
    </time>
  );
}

/** "4 min ago", "in 3 h": short, with the full time on hover. */
export function RelativeTime({
  value,
  now,
}: {
  value: string | null | undefined;
  now: number;
}) {
  if (!value || Number.isNaN(Date.parse(value))) return "—";
  return (
    <time dateTime={value} title={timestamp(value)}>
      {relative(Date.parse(value), now)}
    </time>
  );
}

export function relative(time: number, now: number): string {
  const seconds = Math.round((time - now) / 1000);
  const abs = Math.abs(seconds);
  let text: string;
  if (abs < 45) return seconds <= 0 ? "just now" : "in under a minute";
  if (abs < 90 * 60) text = `${Math.round(abs / 60)} min`;
  else if (abs < 36 * 3600) text = `${Math.round(abs / 3600)} h`;
  else text = `${Math.round(abs / 86400)} d`;
  return seconds < 0 ? `${text} ago` : `in ${text}`;
}

export function duration(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined) return null;
  if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.round((seconds % 3600) / 60)}m`;
}

export const REPO_URLS = {
  frontend: "https://github.com/nitheesh-cpu/AggieSBP-Frontend",
  backend: "https://github.com/nitheesh-cpu/AggieSBP-Backend",
} as const;
export type Repo = keyof typeof REPO_URLS;

export function CommitLink({ repo, commit }: { repo: Repo; commit: string }) {
  return (
    <a
      href={`${REPO_URLS[repo]}/commit/${commit}`}
      target="_blank"
      rel="noopener noreferrer"
      className="font-mono text-accent underline underline-offset-2"
    >
      {commit}
    </a>
  );
}

export function errorMessage(result: PromiseRejectedResult, fallback: string) {
  return result.reason instanceof Error ? result.reason.message : fallback;
}

export function settled<T>(result: PromiseSettledResult<T> | undefined): T | undefined {
  return result?.status === "fulfilled" ? result.value : undefined;
}

/** A small colored dot for a state; the text next to it carries the meaning. */
export function Dot({ tone }: { tone: "good" | "bad" | "warn" | "idle" }) {
  const color = {
    good: "bg-emerald-600 dark:bg-emerald-400",
    bad: "bg-red-600 dark:bg-red-400",
    warn: "bg-amber-500 dark:bg-amber-400",
    idle: "bg-text-muted",
  }[tone];
  return <span aria-hidden="true" className={`inline-block size-2 shrink-0 rounded-full ${color}`} />;
}

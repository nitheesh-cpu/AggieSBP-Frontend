/**
 * The "needs attention" list at the top of the admin Overview: one line per
 * problem, drawn from everything the page already loads. Nothing here
 * fetches; missing inputs (still loading, or an old server) add nothing.
 *
 * Kept free of Next and `@/` imports so `node --test` can load it.
 */
import type { AutodeploySide, AutodeployStatus } from "./autodeploy-status.ts";
import { missedRun, type CronJob } from "./cron-jobs.ts";

export type AttentionLevel = "error" | "warning" | "info";

export interface AttentionItem {
  id: string;
  level: AttentionLevel;
  text: string;
  /** A page or an anchor on the Overview ("#job-review-fetch"). */
  href?: string;
}

export interface AttentionInput {
  now: number;
  health?: {
    database: { status: string };
    redis: { status: string };
    worker: { status: string };
  };
  services?: { unit: string; label: string; state: string }[] | null;
  autodeploy?: AutodeployStatus | null;
  jobs?: CronJob[];
  monitors?: { key: string; name: string; status: string }[];
  gpa?: { status: string } | null;
  counts?: {
    merges?: number;
    links?: number;
    conflicts?: number;
    summaries?: number;
  };
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
const ORDER: Record<AttentionLevel, number> = { error: 0, warning: 1, info: 2 };

function deploySide(name: string, side: AutodeploySide | null): AttentionItem | null {
  if (!side) return null;
  const detail = side.message ? `: ${side.message}` : "";
  switch (side.state) {
    case "failed":
      return { id: `deploy-${name}`, level: "error", text: `${name} deploy failed${detail}`, href: "#deploys" };
    case "needs_attention":
      return { id: `deploy-${name}`, level: "error", text: `${name} deploy needs a person${detail}`, href: "#deploys" };
    case "ci_failed":
      return { id: `deploy-${name}`, level: "warning", text: `${name}: CI failed on the newest commit`, href: "#deploys" };
    case "held":
      return { id: `deploy-${name}`, level: "warning", text: `${name} deploy is held${detail}`, href: "#deploys" };
    case "unreachable":
      return { id: `deploy-${name}`, level: "warning", text: `${name}: GitHub could not be reached`, href: "#deploys" };
    default:
      return null;
  }
}

export function attentionItems(input: AttentionInput): AttentionItem[] {
  const items: AttentionItem[] = [];
  const add = (item: AttentionItem | null) => {
    if (item) items.push(item);
  };

  const { health } = input;
  if (health) {
    if (health.database.status !== "healthy") add({ id: "db", level: "error", text: "Database is unavailable" });
    if (health.redis.status !== "healthy") add({ id: "redis", level: "error", text: "Redis is unavailable" });
    if (health.worker.status !== "healthy" && health.worker.status !== "not_configured") {
      add({
        id: "worker",
        level: "warning",
        text: `Summary worker is ${health.worker.status.replaceAll("_", " ")}; queued rebuilds will wait`,
      });
    }
  }

  for (const service of input.services ?? []) {
    if (service.state !== "active") {
      add({
        id: `service-${service.unit}`,
        level: service.state === "activating" || service.state === "reloading" ? "warning" : "error",
        text: `${service.label} service ${
          service.state === "failed" ? "has failed" : service.state === "inactive" ? "is stopped" : `is ${service.state}`
        }`,
        href: "#services",
      });
    }
  }

  const { autodeploy } = input;
  if (autodeploy) {
    if (autodeploy.stale) {
      add({ id: "autodeploy-stale", level: "warning", text: "Autodeploy has not run in 15 minutes", href: "#deploys" });
    } else if (autodeploy.paused) {
      add({ id: "autodeploy-paused", level: "info", text: "Autodeploy is paused", href: "#deploys" });
    }
    add(deploySide("Site", autodeploy.frontend));
    add(deploySide("API", autodeploy.backend));
  }

  const monitors = new Map((input.monitors ?? []).map((monitor) => [monitor.key, monitor]));
  const shown = new Set<string>();
  for (const job of input.jobs ?? []) {
    if (job.source === "autodeploy") continue;
    const href = `#job-${job.id}`;
    const monitor = job.cronitorKey ? monitors.get(job.cronitorKey) : undefined;
    if (job.cronitorKey) shown.add(job.cronitorKey);
    const run = job.run;
    if (run?.interrupted) {
      add({ id: `job-${job.id}`, level: "warning", text: `${job.label} was interrupted`, href });
    } else if (run && !run.running && run.exitCode !== null && run.exitCode !== 0) {
      add({ id: `job-${job.id}`, level: "error", text: `${job.label} failed (exit ${run.exitCode})`, href });
    } else if (monitor?.status === "failing") {
      add({ id: `job-${job.id}`, level: "error", text: `${job.label} is failing in Cronitor`, href });
    } else if (missedRun(job, input.now)) {
      add({ id: `job-${job.id}`, level: "warning", text: `${job.label} missed its last run`, href });
    }
  }
  for (const monitor of input.monitors ?? []) {
    if (!shown.has(monitor.key) && monitor.status === "failing") {
      add({ id: `monitor-${monitor.key}`, level: "error", text: `${monitor.name} is failing in Cronitor`, href: "#jobs" });
    }
  }

  const gpa = input.gpa?.status;
  if (gpa === "failed" || gpa === "interrupted" || gpa === "completed_with_errors" || gpa === "stale") {
    add({
      id: "gpa",
      level: gpa === "failed" ? "error" : "warning",
      text: `GPA upsert ${gpa === "completed_with_errors" ? "finished with errors" : `is ${gpa}`}`,
      href: "#data",
    });
  }

  const counts = input.counts ?? {};
  if (counts.conflicts) {
    add({
      id: "conflicts",
      level: "warning",
      text: `${plural(counts.conflicts, "instructor link conflict", "instructor link conflicts")}`,
      href: "/admin/instructors",
    });
  }
  if (counts.merges) {
    add({ id: "merges", level: "info", text: `${plural(counts.merges, "merge", "merges")} to review`, href: "/admin/merges" });
  }
  if (counts.links) {
    add({
      id: "links",
      level: "info",
      text: `${plural(counts.links, "instructor link", "instructor links")} to review`,
      href: "/admin/instructors",
    });
  }
  if (counts.summaries) {
    add({
      id: "summaries",
      level: "info",
      text: `${plural(counts.summaries, "summary", "summaries")} waiting for a rebuild`,
      href: "/admin/summaries",
    });
  }

  return items.sort((a, b) => ORDER[a.level] - ORDER[b.level]);
}

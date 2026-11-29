import { test } from "node:test";
import assert from "node:assert/strict";
import { attentionItems } from "./admin-attention.ts";
import type { CronJob } from "./cron-jobs.ts";
import type { AutodeploySide } from "./autodeploy-status.ts";

const NOW = Date.parse("2026-11-29T16:00:00Z");

function job(id: string, fields: Partial<CronJob> = {}): CronJob {
  return {
    id,
    label: id,
    schedule: "30 2 * * *",
    scheduleText: "Daily at 02:30",
    nextRunAt: "2026-11-30T08:30:00Z",
    previousRunAt: "2026-11-29T08:30:00Z",
    command: null,
    source: "crontab",
    cronitorKey: null,
    gpa: false,
    run: null,
    ...fields,
  };
}

const run = (fields: Partial<NonNullable<CronJob["run"]>>) => ({
  startedAt: "2026-11-29T08:30:00Z",
  endedAt: "2026-11-29T08:31:00Z",
  exitCode: 0,
  durationSeconds: 60,
  running: false,
  interrupted: false,
  runs: [],
  outputTail: [],
  ...fields,
});

const side = (fields: Partial<AutodeploySide>): AutodeploySide => ({
  state: "up_to_date",
  live: "abcdef1",
  commit: "abcdef1",
  message: null,
  since: null,
  lastDeploy: null,
  liveSubject: null,
  ci: null,
  pending: [],
  pendingTotal: 0,
  ...fields,
});

test("nothing loaded, nothing to say", () => {
  assert.deepEqual(attentionItems({ now: NOW }), []);
});

test("all healthy says nothing", () => {
  const items = attentionItems({
    now: NOW,
    health: { database: { status: "healthy" }, redis: { status: "healthy" }, worker: { status: "healthy" } },
    services: [{ unit: "aggiermp", label: "API", state: "active" }],
    autodeploy: { checkedAt: "2026-11-29T15:58:00Z", stale: false, paused: false, frontend: side({}), backend: side({}), history: [] },
    jobs: [job("review-fetch", { run: run({}) }), job("plain")],
    monitors: [{ key: "K1", name: "Sections", status: "healthy" }],
    gpa: { status: "succeeded" },
    counts: { merges: 0, links: 0, conflicts: 0, summaries: 0 },
  });
  assert.deepEqual(items, []);
});

test("problems are listed worst first, one line per job", () => {
  const items = attentionItems({
    now: NOW,
    health: { database: { status: "healthy" }, redis: { status: "unavailable" }, worker: { status: "stale" } },
    services: [{ unit: "aggiesbp-web", label: "Website", state: "failed" }],
    autodeploy: {
      checkedAt: "2026-11-29T15:58:00Z",
      stale: false,
      paused: false,
      frontend: side({ state: "ci_failed" }),
      backend: side({ state: "needs_attention", message: "Migration pending." }),
      history: [],
    },
    jobs: [
      job("fetch", { label: "Review fetch", cronitorKey: "K1", run: run({ exitCode: 1 }) }),
      job("merge", { label: "Merge proposals", run: run({ startedAt: "2026-11-28T08:30:00Z" }) }),
      job("purge", { label: "Purge", run: run({ running: true, interrupted: true, exitCode: null }) }),
      job("gpa", { label: "GPA", cronitorKey: "K2" }),
    ],
    monitors: [
      { key: "K1", name: "Review fetch", status: "failing" },
      { key: "K2", name: "GPA", status: "failing" },
      { key: "K9", name: "Old sections", status: "failing" },
    ],
    gpa: { status: "completed_with_errors" },
    counts: { merges: 2, links: 14, conflicts: 1, summaries: 31 },
  });
  assert.deepEqual(
    items.map((item) => [item.level, item.text]),
    [
      ["error", "Redis is unavailable"],
      ["error", "Website service has failed"],
      ["error", "API deploy needs a person: Migration pending."],
      ["error", "Review fetch failed (exit 1)"],
      ["error", "GPA is failing in Cronitor"],
      ["error", "Old sections is failing in Cronitor"],
      ["warning", "Summary worker is stale; queued rebuilds will wait"],
      ["warning", "Site: CI failed on the newest commit"],
      ["warning", "Merge proposals missed its last run"],
      ["warning", "Purge was interrupted"],
      ["warning", "GPA upsert finished with errors"],
      ["warning", "1 instructor link conflict"],
      ["info", "2 merges to review"],
      ["info", "14 instructor links to review"],
      ["info", "31 summaries waiting for a rebuild"],
    ],
  );
  assert.equal(items.find((item) => item.text.startsWith("Review fetch"))?.href, "#job-fetch");
});

test("a stale autodeploy is a warning; paused is only a note", () => {
  const base = { checkedAt: "2026-11-29T15:00:00Z", frontend: null, backend: null, history: [] };
  assert.equal(attentionItems({ now: NOW, autodeploy: { ...base, stale: true, paused: false } })[0].level, "warning");
  assert.equal(attentionItems({ now: NOW, autodeploy: { ...base, stale: false, paused: true } })[0].level, "info");
});

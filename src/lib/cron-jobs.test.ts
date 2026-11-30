import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCronJobs, missedRun } from "./cron-jobs.ts";
import { parseCrontab } from "./crontab.ts";
import { parseCronRunStatus, type CronRunStatus } from "./cron-run-status.ts";
import type { AutodeployStatus } from "./autodeploy-status.ts";

const NOW = new Date(2026, 10, 29, 10, 0); // local time
const local = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).toISOString();

const CRONTAB = `
# Name: Review fetch
30 2 * * * cronitor exec YStGRp /home/opc/bin/cron-run review-fetch -- /home/opc/backend/.venv/bin/python /x/upsert_reviews_and_summaries.py --fetch-only
30 4 * * * /home/opc/bin/cron-run merge-proposals -- /home/opc/backend/.venv/bin/python /x/merge_duplicates.py --propose
0 0 1,15 * * /bin/bash /home/opc/backend/pipelines/gpa/run_in_tmux.sh
`;

function recorder(fields: Partial<CronRunStatus> & { name: string }): CronRunStatus {
  const status = parseCronRunStatus(
    JSON.stringify({ running: false, pid: null, runs: [], outputTail: [], schedule: null, ...fields }),
  );
  assert.ok(status);
  return status;
}

const AUTODEPLOY: AutodeployStatus = {
  checkedAt: NOW.toISOString(),
  stale: false,
  paused: false,
  frontend: null,
  backend: null,
  history: [],
};

test("joins the crontab, recorder files and autodeploy", () => {
  const jobs = buildCronJobs({
    entries: parseCrontab(CRONTAB),
    recorders: [
      recorder({ name: "review-fetch", startedAt: local(29, 2, 30), endedAt: local(29, 2, 31), exitCode: 0, durationSeconds: 61 }),
      recorder({ name: "cloudflare-ips", schedule: "0 3 1 * *", startedAt: local(1, 3), endedAt: local(1, 3), exitCode: 0 }),
      recorder({ name: "orphan" }),
    ],
    autodeploy: AUTODEPLOY,
    now: NOW,
    isAlive: () => true,
  });
  assert.deepEqual(
    jobs.map((job) => [job.id, job.source, job.scheduleText]),
    [
      ["review-fetch", "crontab", "Daily at 02:30"],
      ["merge-proposals", "crontab", "Daily at 04:30"],
      ["gpa", "crontab", "On the 1st and 15th at 00:00"],
      ["cloudflare-ips", "recorder", "On the 1st at 03:00"],
      ["orphan", "recorder", "Schedule unknown"],
      ["aggiesbp-autodeploy", "autodeploy", "Every 5 minutes"],
    ],
  );
  const [fetch, merge, gpa] = jobs;
  assert.equal(fetch.cronitorKey, "YStGRp");
  assert.equal(fetch.run?.exitCode, 0);
  assert.equal(fetch.nextRunAt, local(30, 2, 30));
  assert.equal(fetch.previousRunAt, local(29, 2, 30));
  assert.equal(merge.run, null);
  assert.equal(gpa.gpa, true);
  assert.equal(jobs[5].run?.startedAt, NOW.toISOString());
});

test("the autodeploy line in a crontab takes its run from autodeploy's status", () => {
  const jobs = buildCronJobs({
    entries: parseCrontab("*/5 * * * * /usr/sbin/runuser -u opc -- /home/opc/bin/aggiesbp-autodeploy.sh\n"),
    recorders: [],
    autodeploy: AUTODEPLOY,
    now: NOW,
    isAlive: () => true,
  });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].source, "autodeploy");
  assert.equal(jobs[0].run?.startedAt, NOW.toISOString());
});

test("a running job whose process is gone is interrupted", () => {
  const [job] = buildCronJobs({
    entries: parseCrontab(CRONTAB).slice(0, 1),
    recorders: [recorder({ name: "review-fetch", running: true, pid: 99, startedAt: local(29, 2, 30) })],
    autodeploy: null,
    now: NOW,
    isAlive: (pid) => pid !== 99,
  });
  assert.equal(job.run?.running, true);
  assert.equal(job.run?.interrupted, true);
});

test("missed runs", () => {
  const build = (startedAt: string, running = false) =>
    buildCronJobs({
      entries: parseCrontab(CRONTAB).slice(0, 1),
      recorders: [recorder({ name: "review-fetch", startedAt, running, pid: running ? 5 : null })],
      autodeploy: null,
      now: NOW,
      isAlive: () => true,
    })[0];
  assert.equal(missedRun(build(local(29, 2, 30)), NOW.getTime()), false);
  assert.equal(missedRun(build(local(28, 2, 30)), NOW.getTime()), true);
  assert.equal(missedRun(build(local(28, 2, 30), true), NOW.getTime()), false);
  // Just past 02:30: too early to call it missed.
  assert.equal(missedRun(build(local(28, 2, 30)), Date.parse(local(29, 2, 35))), false);
});

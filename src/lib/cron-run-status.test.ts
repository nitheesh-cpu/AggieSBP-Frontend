import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_RUN_STATUS_BYTES, parseCronRunStatus } from "./cron-run-status.ts";

const FINISHED = {
  name: "review-fetch",
  schedule: null,
  running: false,
  pid: null,
  startedAt: "2026-11-29T02:30:00Z",
  endedAt: "2026-11-29T02:31:12Z",
  exitCode: 1,
  durationSeconds: 72.4,
  runs: [
    { startedAt: "2026-11-29T02:30:00Z", endedAt: "2026-11-29T02:31:12Z", exitCode: 1, durationSeconds: 72.4 },
    { startedAt: "2026-11-28T02:30:00Z", endedAt: "2026-11-28T02:31:00Z", exitCode: 0, durationSeconds: 60 },
  ],
  outputTail: ["Fetched 12 professors", "Error: RMP returned 502"],
};

test("reads a finished run", () => {
  const status = parseCronRunStatus(JSON.stringify(FINISHED));
  assert.ok(status);
  assert.equal(status.exitCode, 1);
  assert.equal(status.durationSeconds, 72.4);
  assert.equal(status.runs.length, 2);
  assert.equal(status.runs[1].exitCode, 0);
  assert.deepEqual(status.outputTail, FINISHED.outputTail);
});

test("a running job has no result yet", () => {
  const status = parseCronRunStatus(
    JSON.stringify({ ...FINISHED, running: true, pid: 4242, endedAt: null, exitCode: null, durationSeconds: null }),
  );
  assert.equal(status?.running, true);
  assert.equal(status?.pid, 4242);
  assert.equal(status?.exitCode, null);
});

test("root jobs carry their schedule", () => {
  assert.equal(parseCronRunStatus(JSON.stringify({ ...FINISHED, schedule: "0 3 1 * *" }))?.schedule, "0 3 1 * *");
  assert.equal(parseCronRunStatus(JSON.stringify({ ...FINISHED, schedule: "0 3 * * *; rm -rf /" }))?.schedule, null);
});

test("unexpected values are dropped", () => {
  const status = parseCronRunStatus(
    JSON.stringify({
      ...FINISHED,
      exitCode: "1",
      durationSeconds: -3,
      runs: [{ startedAt: "never" }, "x", { startedAt: "2026-11-28T02:30:00Z", exitCode: 999 }],
      outputTail: ["ok", 5, "\u001b[31mred\u001b[0m", "y".repeat(400)],
    }),
  );
  assert.equal(status?.exitCode, null);
  assert.equal(status?.durationSeconds, null);
  assert.deepEqual(status?.runs, [
    { startedAt: "2026-11-28T02:30:00.000Z", endedAt: null, exitCode: null, durationSeconds: null },
  ]);
  assert.deepEqual(status?.outputTail.slice(0, 2), ["ok", "[31mred[0m"]);
  assert.equal(status?.outputTail[2].length, 300);
});

test("rejects broken, oversized or nameless files", () => {
  assert.equal(parseCronRunStatus("{"), null);
  assert.equal(parseCronRunStatus("[]"), null);
  assert.equal(parseCronRunStatus(JSON.stringify({ ...FINISHED, name: "../etc" })), null);
  assert.equal(parseCronRunStatus(" ".repeat(MAX_RUN_STATUS_BYTES + 1)), null);
});

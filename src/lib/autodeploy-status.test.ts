import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_STATUS_BYTES, parseAutodeployStatus } from "./autodeploy-status.ts";

const NOW = Date.parse("2026-11-26T20:00:00Z");
const FILE = {
  checkedAt: "2026-11-26T19:55:00Z",
  paused: false,
  frontend: {
    state: "deployed",
    live: "c7d5bed",
    commit: "c7d5bed",
    message: null,
    since: "2026-11-26T18:59:41Z",
    lastDeploy: { commit: "c7d5bed", at: "2026-11-26T18:59:41Z" },
  },
  backend: {
    state: "needs_attention",
    live: "c9ce343",
    commit: "abcdef1",
    message: "Tracked files in the VM checkout have local edits (requirements.txt).",
    since: "2026-11-26T19:50:00Z",
    lastDeploy: null,
  },
};

test("reads both sides of a fresh status file", () => {
  const status = parseAutodeployStatus(JSON.stringify(FILE), NOW);
  assert.ok(status);
  assert.equal(status.stale, false);
  assert.equal(status.paused, false);
  assert.equal(status.frontend?.state, "deployed");
  assert.deepEqual(status.frontend?.lastDeploy, { commit: "c7d5bed", at: "2026-11-26T18:59:41.000Z" });
  assert.equal(status.backend?.state, "needs_attention");
  assert.match(status.backend?.message ?? "", /requirements\.txt/);
});

test("marks a status older than 15 minutes as stale", () => {
  const status = parseAutodeployStatus(JSON.stringify({ ...FILE, checkedAt: "2026-11-26T19:40:00Z" }), NOW);
  assert.equal(status?.stale, true);
});

test("a side that never ran is null", () => {
  const status = parseAutodeployStatus(JSON.stringify({ ...FILE, backend: null }), NOW);
  assert.equal(status?.backend, null);
});

test("unexpected values are dropped, not shown", () => {
  const status = parseAutodeployStatus(
    JSON.stringify({
      ...FILE,
      frontend: { state: "rm -rf", live: "<script>", commit: 7, since: "never", lastDeploy: { commit: "zzz", at: "x" } },
    }),
    NOW,
  );
  assert.deepEqual(status?.frontend, {
    state: "unknown",
    live: null,
    commit: null,
    message: null,
    since: null,
    lastDeploy: null,
    liveSubject: null,
    ci: null,
    pending: [],
    pendingTotal: 0,
  });
});

test("files written before history and pending existed still read", () => {
  const status = parseAutodeployStatus(JSON.stringify(FILE), NOW);
  assert.deepEqual(status?.history, []);
  assert.deepEqual(status?.backend?.pending, []);
  assert.equal(status?.backend?.ci, null);
});

test("reads pending commits, CI and history", () => {
  const status = parseAutodeployStatus(
    JSON.stringify({
      ...FILE,
      backend: {
        ...FILE.backend,
        state: "waiting_ci",
        liveSubject: "fix: something\twith a tab",
        ci: "pending",
        pending: [
          { sha: "abcdef1234", subject: "feat: newest" },
          { sha: "nope", subject: "dropped" },
          { sha: "1234567", subject: null },
        ],
        pendingTotal: 14,
      },
      history: [
        { side: "backend", commit: "c9ce343", subject: "fix: a", state: "deployed", at: "2026-11-26T19:00:00Z", message: null },
        { side: "web", commit: "c9ce343", state: "deployed", at: "2026-11-26T19:00:00Z" },
        { side: "frontend", commit: "c7d5bed", state: "rolled_back", at: "2026-11-26T18:00:00Z" },
        { side: "frontend", commit: "c7d5bed", state: "failed", at: "2026-11-26T17:00:00Z", message: "Build failed twice." },
      ],
    }),
    NOW,
  );
  assert.equal(status?.backend?.liveSubject, "fix: something with a tab");
  assert.equal(status?.backend?.ci, "pending");
  assert.deepEqual(status?.backend?.pending, [
    { sha: "abcdef1", subject: "feat: newest" },
    { sha: "1234567", subject: null },
  ]);
  assert.equal(status?.backend?.pendingTotal, 14);
  assert.deepEqual(
    status?.history.map((entry) => [entry.side, entry.state, entry.message]),
    [
      ["backend", "deployed", null],
      ["frontend", "failed", "Build failed twice."],
    ],
  );
});

test("rejects broken, oversized or shapeless files", () => {
  assert.equal(parseAutodeployStatus("{", NOW), null);
  assert.equal(parseAutodeployStatus("[]", NOW), null);
  assert.equal(parseAutodeployStatus(JSON.stringify({ paused: true }), NOW), null);
  assert.equal(parseAutodeployStatus(" ".repeat(MAX_STATUS_BYTES + 1), NOW), null);
});

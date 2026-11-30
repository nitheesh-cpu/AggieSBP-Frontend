import { test } from "node:test";
import assert from "node:assert/strict";
import { displayCommand, parseCrontab, parseCrontabs } from "./crontab.ts";

const CRONTAB = `
# m h dom mon dow command
SHELL=/bin/bash
PATH=/home/opc/.local/bin:/usr/local/bin:/usr/bin
CRONITOR_API_KEY=abc123secretvalue
MAILTO=""

# Name: Review fetch
30 2 * * * cronitor exec YStGRp /home/opc/bin/cron-run review-fetch -- /home/opc/backend/.venv/bin/python /home/opc/backend/pipelines/professors/upsert_reviews_and_summaries.py --fetch-only
30 4 * * * cronitor exec YJfCrM /home/opc/backend/.venv/bin/python /home/opc/backend/pipelines/professors/merge_duplicates.py --propose
0 0 1,15 * * /bin/bash /home/opc/backend/pipelines/gpa/run_in_tmux.sh
15 3 * * * cd /home/opc/backend && /home/opc/backend/.venv/bin/python -m pipelines.maintenance.purge_expired_data
0 4 1 * * cronitor exec FnepfT "/home/opc/backend/.venv/bin/python /home/opc/backend/pipelines/professors/unmatched_instructors.py --rmp --write-proposals"
@reboot /home/opc/bin/start-something.sh
61 * * * * /broken/line.sh
#30 5 * * * /disabled/job.sh
*/10 * * * * SECRET_TOKEN=hunter2 /home/opc/bin/thing.sh --api-key sk_live_abcdef --token=xyz
`;

test("reads every job and skips env lines, comments and broken lines", () => {
  const jobs = parseCrontab(CRONTAB);
  assert.deepEqual(
    jobs.map((job) => [job.name, job.schedule]),
    [
      ["review-fetch", "30 2 * * *"],
      ["merge-duplicates", "30 4 * * *"],
      ["gpa", "0 0 1,15 * *"],
      ["purge-expired-data", "15 3 * * *"],
      ["unmatched-instructors", "0 4 1 * *"],
      ["start-something", "@reboot"],
      ["thing", "*/10 * * * *"],
    ],
  );
  for (const job of jobs) {
    assert.doesNotMatch(JSON.stringify(job), /abc123secretvalue|hunter2|sk_live_abcdef|xyz/);
  }
});

test("names, labels, Cronitor keys and the run recorder", () => {
  const [fetch, merge, gpa, , unmatched] = parseCrontab(CRONTAB);
  assert.equal(fetch.label, "Review fetch");
  assert.equal(fetch.cronitorKey, "YStGRp");
  assert.equal(fetch.recorderName, "review-fetch");
  assert.equal(fetch.command, "python ~/backend/pipelines/professors/upsert_reviews_and_summaries.py --fetch-only");
  assert.equal(merge.label, "Merge duplicates");
  assert.equal(merge.recorderName, null);
  assert.equal(gpa.gpa, true);
  assert.equal(gpa.label, "Gpa");
  assert.equal(unmatched.cronitorKey, "FnepfT");
  assert.equal(unmatched.command, "python ~/backend/pipelines/professors/unmatched_instructors.py --rmp --write-proposals");
});

test("a # Name: comment only labels the next job", () => {
  const jobs = parseCrontab("# Name: Autodeploy\n*/5 * * * * /usr/sbin/runuser -u opc -- /home/opc/bin/aggiesbp-autodeploy.sh\n0 1 * * * /x/y.sh\n");
  assert.equal(jobs[0].label, "Autodeploy");
  assert.equal(jobs[0].name, "aggiesbp-autodeploy");
  assert.equal(jobs[0].command, "~/bin/aggiesbp-autodeploy.sh");
  assert.equal(jobs[1].label, "Y");
});

test("several crontabs keep names unique, and bracketed notes leave labels", () => {
  const jobs = parseCrontabs([
    "0 1 * * * /a/sync.sh\n",
    "# Name: autodeploy (tools/deploy/README.md in the parent repo)\n*/5 * * * * /usr/sbin/runuser -u opc -- /home/opc/bin/aggiesbp-autodeploy.sh\n0 2 * * * /b/sync.sh\n",
  ]);
  assert.deepEqual(jobs.map((job) => [job.name, job.label]), [
    ["sync", "Sync"],
    ["aggiesbp-autodeploy", "Autodeploy"],
    ["sync-2", "Sync"],
  ]);
});

test("a job that starts with cd is named after the folder", () => {
  const [job] = parseCrontab("*/5 * * * * cd /home/opc/ibm-scraper && export $(grep -v '^#' .env | xargs) && /usr/bin/node scraper.js\n");
  assert.deepEqual([job.name, job.label], ["ibm-scraper", "Ibm scraper"]);
});

test("duplicate names get a suffix", () => {
  const jobs = parseCrontab("0 1 * * * /a/sync.sh x\n0 2 * * * /b/sync.sh y\n");
  assert.deepEqual(jobs.map((job) => job.name), ["sync", "sync-2"]);
});

test("commands hide secrets and long tokens", () => {
  assert.equal(displayCommand("A=1 B='two words' /x/run.sh --password hunter2 -k"), "/x/run.sh --password *** -k");
  assert.equal(displayCommand("curl --secret=abc https://x"), "curl --secret=*** https://x");
  assert.equal(displayCommand("notify 0123456789abcdef0123456789abcdef"), "notify ***");
  assert.equal(displayCommand("ab ".repeat(200)).length, 400);
});

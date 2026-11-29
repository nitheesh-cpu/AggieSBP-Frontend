import { test } from "node:test";
import assert from "node:assert/strict";
import { describeCron, nextRun, parseCron, previousRun } from "./cron-schedule.ts";

// Local-time dates, so the tests pass in any time zone.
const at = (y: number, mo: number, d: number, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi);

function schedule(expression: string) {
  const parsed = parseCron(expression);
  assert.ok(parsed, `${expression} should parse`);
  return parsed;
}

test("describes the schedules the VM uses", () => {
  const cases: [string, string][] = [
    ["*/5 * * * *", "Every 5 minutes"],
    ["* * * * *", "Every minute"],
    ["17 * * * *", "Hourly at :17"],
    ["30 2 * * *", "Daily at 02:30"],
    ["30 4 * * *", "Daily at 04:30"],
    ["0 0 1,15 * *", "On the 1st and 15th at 00:00"],
    ["0 4 1 * *", "On the 1st at 04:00"],
    ["0 3 * * 0", "Sun at 03:00"],
    ["0 3 * * 1-5", "Mon, Tue, Wed, Thu, Fri at 03:00"],
    ["0 */6 * * *", "Every 6 hours at :00"],
    ["0 6,18 * * *", "Daily at 06:00 and 18:00"],
    ["0 0 1 1 *", "On the 1st at 00:00 in Jan"],
    ["@daily", "Daily at 00:00"],
    ["@hourly", "Hourly at :00"],
  ];
  for (const [expression, words] of cases) {
    assert.equal(describeCron(schedule(expression)), words, expression);
  }
});

test("falls back to the expression when no phrase fits", () => {
  assert.equal(describeCron(schedule("5,10 1-12 * * *")), "5,10 1-12 * * *");
});

test("rejects what cron would reject", () => {
  for (const bad of ["", "* * * *", "60 * * * *", "* 24 * * *", "* * 0 * *", "* * * 13 *", "*/0 * * * *", "@reboot", "5-1 * * * *", "a b c d e"]) {
    assert.equal(parseCron(bad), null, bad);
  }
});

test("accepts names, ranges, steps and Sunday as 7", () => {
  const parsed = schedule("0 9 * jan-mar mon,7");
  assert.deepEqual([...parsed.months].sort((a, b) => a - b), [1, 2, 3]);
  assert.deepEqual([...parsed.weekdays].sort(), [0, 1]);
  assert.deepEqual([...schedule("5/20 * * * *").minutes], [5, 25, 45]);
});

test("next run", () => {
  assert.deepEqual(nextRun(schedule("30 2 * * *"), at(2026, 11, 29, 1, 0)), at(2026, 11, 29, 2, 30));
  assert.deepEqual(nextRun(schedule("30 2 * * *"), at(2026, 11, 29, 2, 30)), at(2026, 11, 30, 2, 30));
  assert.deepEqual(nextRun(schedule("*/5 * * * *"), at(2026, 11, 29, 10, 2)), at(2026, 11, 29, 10, 5));
  assert.deepEqual(nextRun(schedule("0 0 1,15 * *"), at(2026, 11, 29, 12, 0)), at(2026, 12, 1, 0, 0));
  assert.deepEqual(nextRun(schedule("0 4 1 * *"), at(2026, 12, 15)), at(2027, 1, 1, 4, 0));
  assert.deepEqual(nextRun(schedule("0 0 29 2 *"), at(2026, 3, 1)), at(2028, 2, 29));
});

test("day-of-month and day-of-week restricted together match either", () => {
  // 2026-11-29 is a Sunday; the 1st or any Sunday.
  assert.deepEqual(nextRun(schedule("0 12 1 * 0"), at(2026, 11, 28, 13, 0)), at(2026, 11, 29, 12, 0));
});

test("previous run", () => {
  assert.deepEqual(previousRun(schedule("30 2 * * *"), at(2026, 11, 29, 10, 0)), at(2026, 11, 29, 2, 30));
  assert.deepEqual(previousRun(schedule("30 2 * * *"), at(2026, 11, 29, 2, 0)), at(2026, 11, 28, 2, 30));
  assert.deepEqual(previousRun(schedule("30 2 * * *"), at(2026, 11, 29, 2, 30)), at(2026, 11, 29, 2, 30));
  assert.deepEqual(previousRun(schedule("0 0 1,15 * *"), at(2026, 11, 29, 12, 0)), at(2026, 11, 15));
  assert.deepEqual(previousRun(schedule("0 4 1 * *"), at(2026, 1, 1, 3, 0)), at(2025, 12, 1, 4, 0));
  assert.deepEqual(previousRun(schedule("*/5 * * * *"), at(2026, 11, 29, 10, 7)), at(2026, 11, 29, 10, 5));
});

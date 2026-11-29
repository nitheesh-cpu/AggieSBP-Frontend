/**
 * Cron expressions for the admin Overview's job list: parse the five fields
 * (and the @daily style macros), say them in words, and find the next and
 * previous run. Times are local to the process, so the site-status route,
 * which runs on the VM, gets the same answers as the VM's cron daemon.
 *
 * Kept free of Next and `@/` imports so `node --test` can load it.
 */

export interface CronSchedule {
  expression: string;
  /** The five fields as written, after macros are expanded. */
  fields: [string, string, string, string, string];
  minutes: ReadonlySet<number>;
  hours: ReadonlySet<number>;
  days: ReadonlySet<number>;
  months: ReadonlySet<number>;
  weekdays: ReadonlySet<number>;
  /** Cron matches day-of-month OR day-of-week when both are restricted. */
  daysRestricted: boolean;
  weekdaysRestricted: boolean;
}

const MACROS: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

const MONTH_NAMES = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAY_NAMES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const RANGES: [number, number, string[] | null][] = [
  [0, 59, null],
  [0, 23, null],
  [1, 31, null],
  [1, 12, MONTH_NAMES],
  [0, 7, DAY_NAMES],
];

function value(token: string, min: number, names: string[] | null): number | null {
  if (names) {
    const index = names.indexOf(token.toLowerCase());
    if (index >= 0) return index + min;
  }
  if (!/^\d{1,2}$/.test(token)) return null;
  return Number(token);
}

function field(text: string, index: number): Set<number> | null {
  const [min, max, names] = RANGES[index];
  const result = new Set<number>();
  for (const part of text.split(",")) {
    const match = /^(\*|[a-z0-9]+(?:-[a-z0-9]+)?)(?:\/(\d{1,2}))?$/i.exec(part);
    if (!match) return null;
    const step = match[2] === undefined ? 1 : Number(match[2]);
    if (step < 1) return null;
    let low: number;
    let high: number;
    if (match[1] === "*") {
      low = min;
      high = max;
    } else {
      const [a, b] = match[1].split("-");
      const start = value(a, min, names);
      const end = b === undefined ? null : value(b, min, names);
      if (start === null || (b !== undefined && end === null)) return null;
      low = start;
      // "5/15" means 5, 20, 35, 50: from the start to the end of the range.
      high = end ?? (match[2] === undefined ? start : max);
    }
    if (low < min || high > max || low > high) return null;
    for (let n = low; n <= high; n += step) result.add(index === 4 && n === 7 ? 0 : n);
  }
  return result;
}

/** Null for anything cron would reject, and for @reboot (no schedule). */
export function parseCron(expression: string): CronSchedule | null {
  const trimmed = expression.trim().replace(/\s+/g, " ");
  const expanded = MACROS[trimmed.toLowerCase()] ?? trimmed;
  const parts = expanded.split(" ");
  if (parts.length !== 5) return null;
  const sets = parts.map((part, index) => field(part, index));
  if (sets.some((set) => set === null || set.size === 0)) return null;
  const [minutes, hours, days, months, weekdays] = sets as Set<number>[];
  return {
    expression: trimmed,
    fields: parts as CronSchedule["fields"],
    minutes,
    hours,
    days,
    months,
    weekdays,
    daysRestricted: !parts[2].startsWith("*"),
    weekdaysRestricted: !parts[4].startsWith("*"),
  };
}

function dayMatches(schedule: CronSchedule, date: Date): boolean {
  const day = schedule.days.has(date.getDate());
  const weekday = schedule.weekdays.has(date.getDay());
  if (schedule.daysRestricted && schedule.weekdaysRestricted) return day || weekday;
  return day && weekday;
}

// About two years of skipping; any real expression matches long before.
const MAX_STEPS = 200_000;

/** The first run strictly after `after`, in local time. */
export function nextRun(schedule: CronSchedule, after: Date): Date | null {
  const date = new Date(after.getTime());
  date.setSeconds(0, 0);
  date.setMinutes(date.getMinutes() + 1);
  for (let step = 0; step < MAX_STEPS; step++) {
    if (!schedule.months.has(date.getMonth() + 1)) {
      date.setMonth(date.getMonth() + 1, 1);
      date.setHours(0, 0, 0, 0);
    } else if (!dayMatches(schedule, date)) {
      date.setDate(date.getDate() + 1);
      date.setHours(0, 0, 0, 0);
    } else if (!schedule.hours.has(date.getHours())) {
      date.setHours(date.getHours() + 1, 0, 0, 0);
    } else if (!schedule.minutes.has(date.getMinutes())) {
      date.setMinutes(date.getMinutes() + 1, 0, 0);
    } else {
      return date;
    }
  }
  return null;
}

/** The last run at or before `before`, in local time. */
export function previousRun(schedule: CronSchedule, before: Date): Date | null {
  const date = new Date(before.getTime());
  date.setSeconds(0, 0);
  for (let step = 0; step < MAX_STEPS; step++) {
    if (!schedule.months.has(date.getMonth() + 1)) {
      date.setDate(1);
      date.setHours(0, 0, 0, 0);
      date.setMinutes(-1);
    } else if (!dayMatches(schedule, date)) {
      date.setHours(0, 0, 0, 0);
      date.setMinutes(-1);
    } else if (!schedule.hours.has(date.getHours())) {
      date.setMinutes(0, 0, 0);
      date.setMinutes(-1);
    } else if (!schedule.minutes.has(date.getMinutes())) {
      date.setMinutes(date.getMinutes() - 1, 0, 0);
    } else {
      return date;
    }
  }
  return null;
}

const pad = (n: number) => String(n).padStart(2, "0");

function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const sorted = (set: ReadonlySet<number>) => [...set].sort((a, b) => a - b);
const stepOf = (text: string) => /^\*\/(\d+)$/.exec(text)?.[1];

/** "Daily at 02:30", "Every 5 minutes", or the expression when no phrase fits. */
export function describeCron(schedule: CronSchedule): string {
  const [minuteText, hourText, dayText, monthText, weekdayText] = schedule.fields;
  const minutes = sorted(schedule.minutes);
  const hours = sorted(schedule.hours);
  const everyDay = dayText === "*" && weekdayText === "*";

  let months = "";
  if (monthText !== "*") {
    months = ` in ${list(sorted(schedule.months).map((m) => MONTH_NAMES[m - 1].replace(/^./, (c) => c.toUpperCase())))}`;
  }

  if (everyDay && hourText === "*" && monthText === "*") {
    if (minuteText === "*") return "Every minute";
    const step = stepOf(minuteText);
    if (step) return step === "1" ? "Every minute" : `Every ${step} minutes`;
    if (minutes.length === 1) return `Hourly at :${pad(minutes[0])}`;
    return schedule.expression;
  }
  if (minutes.length !== 1) return schedule.expression;

  let when: string;
  const hourStep = stepOf(hourText);
  if (hourStep) {
    when = `every ${hourStep === "1" ? "hour" : `${hourStep} hours`} at :${pad(minutes[0])}`;
  } else if (hours.length <= 4) {
    when = `at ${list(hours.map((h) => `${pad(h)}:${pad(minutes[0])}`))}`;
  } else {
    return schedule.expression;
  }

  let days: string;
  if (everyDay) {
    days = hourStep ? "" : "Daily";
  } else if (dayText === "*" && weekdayText !== "*") {
    days = sorted(schedule.weekdays)
      .map((d) => DAY_NAMES[d].replace(/^./, (c) => c.toUpperCase()))
      .join(", ");
  } else if (weekdayText === "*" && schedule.days.size <= 4) {
    days = `${dayText.includes("/") ? "Days" : "On the"} ${list(sorted(schedule.days).map(ordinal))}`;
  } else {
    return schedule.expression;
  }
  const phrase = days ? `${days} ${when}` : when.replace(/^./, (c) => c.toUpperCase());
  return `${phrase}${months}`;
}

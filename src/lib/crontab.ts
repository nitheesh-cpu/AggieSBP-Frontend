/**
 * Reads `crontab -l` output for the admin Overview's job list. The text is
 * the VM's own crontab, but it is still treated carefully: env lines are
 * dropped (they can hold keys), and commands are shortened and redacted
 * before they leave the server.
 *
 * Kept free of Next and `@/` imports so `node --test` can load it.
 */
import { parseCron } from "./cron-schedule.ts";

export interface CrontabEntry {
  /** Stable id: the cron-run name, else the script name. */
  name: string;
  /** From a `# Name:` comment above the line, else made from `name`. */
  label: string;
  /** The schedule as written ("30 2 * * *", "@daily"). */
  schedule: string;
  /** Shortened and redacted command, for display only. */
  command: string;
  cronitorKey: string | null;
  /** The name passed to `cron-run`, when the line uses the run recorder. */
  recorderName: string | null;
  /** The GPA import launches into tmux; its progress comes from the GPA snapshot. */
  gpa: boolean;
}

export const MAX_CRONTAB_BYTES = 64 * 1024;
export const RECORDER_NAME = /^[a-z0-9][a-z0-9-]{0,39}$/;
const ENV_LINE = /^[A-Za-z_][A-Za-z0-9_]*\s*=/;
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|\S*)\s+/;
const GENERIC_SCRIPTS = new Set(["run", "run_in_tmux", "main", "__main__", "cron", "job"]);

/** Splits on spaces, keeping quoted parts together (quotes stay in the token). */
function tokens(command: string): string[] {
  return command.match(/(?:"[^"]*"|'[^']*'|\S)+/g) ?? [];
}

const unquote = (token: string) => token.replace(/^(["'])(.*)\1$/, "$2");
const basename = (path: string) => unquote(path).split("/").filter(Boolean).pop() ?? "";

function scriptName(parts: string[]): string | null {
  const module = parts.indexOf("-m");
  if (module >= 0 && parts[module + 1]) {
    return parts[module + 1].split(".").pop() || null;
  }
  for (const part of parts) {
    const path = unquote(part);
    const match = /([^/]+)\.(py|sh)$/.exec(path);
    if (!match) continue;
    if (!GENERIC_SCRIPTS.has(match[1])) return match[1];
    const folder = path.split("/").slice(-2, -1)[0];
    return folder || match[1];
  }
  // `cd /home/opc/ibm-scraper && ... && node scraper.js`: the folder names the job.
  if (parts[0] === "cd" && parts[1]) return basename(parts[1]) || null;
  const first = parts[0] ? basename(parts[0]) : "";
  return first || null;
}

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "job";
}

function labelFrom(name: string): string {
  const words = name.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const SECRET_ARG = /^(--?[\w-]*(?:key|token|secret|password|passwd|pat)[\w-]*)(=.*)?$/i;

/** The command as shown on the page: no env values, no secrets, short paths. */
export function displayCommand(command: string): string {
  let rest = command.trim();
  while (ASSIGNMENT.test(rest)) rest = rest.replace(ASSIGNMENT, "");
  const parts = tokens(rest);
  const shown: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    let part = parts[i];
    const secret = SECRET_ARG.exec(part);
    if (secret) {
      if (secret[2] !== undefined) {
        shown.push(`${secret[1]}=***`);
      } else {
        shown.push(part);
        if (i + 1 < parts.length && !parts[i + 1].startsWith("-")) {
          shown.push("***");
          i++;
        }
      }
      continue;
    }
    part = part
      .replace(/^(["']?)\S*\/\.venv\/bin\/python[\d.]*/, "$1python")
      .replace(/\/home\/opc\//g, "~/")
      .replace(/(^|[="'])[A-Za-z0-9_-]{32,}(?=$|["'])/g, "$1***");
    shown.push(part);
  }
  const text = shown.join(" ");
  return text.length > 400 ? `${text.slice(0, 399)}…` : text;
}

/** The parts of a cron line after its schedule: wrappers peeled off, named. */
function readCommand(raw: string) {
  let rest = raw.trim();
  while (ASSIGNMENT.test(rest)) rest = rest.replace(ASSIGNMENT, "");
  let parts = tokens(rest);
  let cronitorKey: string | null = null;
  let recorderName: string | null = null;

  for (let guard = 0; guard < 6 && parts.length; guard++) {
    const program = basename(parts[0]);
    if (parts.length === 1 && /^(["']).*\s.*\1$/.test(parts[0])) {
      // `cronitor exec KEY "python job.py --flag"`: the command is one quoted string.
      parts = tokens(unquote(parts[0]));
    } else if (program === "runuser" || program === "sudo") {
      const separator = parts.indexOf("--");
      parts = separator >= 0 ? parts.slice(separator + 1) : parts.slice(1);
    } else if (program === "cronitor" && parts[1] === "exec" && parts[2]) {
      const key = unquote(parts[2]);
      cronitorKey = /^[A-Za-z0-9_-]{1,64}$/.test(key) ? key : null;
      parts = parts.slice(3);
    } else if (program === "cron-run" && parts[1]) {
      const name = unquote(parts[1]);
      recorderName = RECORDER_NAME.test(name) ? name : null;
      const separator = parts.indexOf("--");
      parts = separator >= 0 ? parts.slice(separator + 1) : [];
    } else {
      break;
    }
  }
  return { parts, cronitorKey, recorderName };
}

/** Every job in the crontab, in file order. Lines cron would reject are skipped. */
export function parseCrontab(text: string): CrontabEntry[] {
  if (text.length > MAX_CRONTAB_BYTES) text = text.slice(0, MAX_CRONTAB_BYTES);
  const entries: CrontabEntry[] = [];
  const used = new Map<string, number>();
  let label: string | null = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      const named = /^#\s*Name:\s*(.+)$/i.exec(line);
      // "autodeploy (tools/deploy/README.md ...)": the note in brackets is for people editing the crontab.
      if (named) {
        const text = named[1].replace(/\s*\(.*\)\s*$/, "").trim().slice(0, 80);
        label = text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
      }
      continue;
    }
    if (ENV_LINE.test(line)) continue;

    const words = line.split(/\s+/);
    const macro = words[0].startsWith("@");
    const schedule = macro ? words[0] : words.slice(0, 5).join(" ");
    const commandText = line
      .slice(line.indexOf(words[0]))
      .replace(macro ? /^\S+\s*/ : /^(?:\S+\s+){5}/, "");
    const reboot = macro && words[0].toLowerCase() === "@reboot";
    if (!commandText || (!reboot && !parseCron(schedule))) {
      label = null;
      continue;
    }

    const { parts, cronitorKey, recorderName } = readCommand(commandText);
    const base = recorderName ?? slug(scriptName(parts) ?? "job");
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    const name = seen ? `${base}-${seen + 1}` : base;
    entries.push({
      name,
      label: label ?? labelFrom(recorderName ?? scriptName(parts) ?? name),
      schedule,
      command: displayCommand(parts.join(" ")),
      cronitorKey,
      recorderName,
      gpa: /pipelines\/gpa\//.test(commandText),
    });
    label = null;
  }
  return entries;
}

/** Several crontabs (opc's, then the copy of root's), with names kept unique across them. */
export function parseCrontabs(texts: string[]): CrontabEntry[] {
  const used = new Map<string, number>();
  return texts.flatMap((text) =>
    parseCrontab(text).map((entry) => {
      const seen = used.get(entry.name) ?? 0;
      used.set(entry.name, seen + 1);
      return seen ? { ...entry, name: `${entry.name}-${seen + 1}` } : entry;
    }),
  );
}

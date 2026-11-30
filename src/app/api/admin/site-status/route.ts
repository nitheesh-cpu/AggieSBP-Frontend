import { execFile } from "node:child_process";
import { basename } from "node:path";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-gate";
import { canReadVm, fixtureDir, jsonFiles, processAlive, readCapped, vmPath } from "@/lib/admin-vm";
import { MAX_STATUS_BYTES, parseAutodeployStatus, type AutodeployStatus } from "@/lib/autodeploy-status";
import { buildCronJobs, type CronOverview } from "@/lib/cron-jobs";
import { MAX_RUN_STATUS_BYTES, parseCronRunStatus, type CronRunStatus } from "@/lib/cron-run-status";
import { MAX_CRONTAB_BYTES, parseCrontabs } from "@/lib/crontab";

/**
 * What is running on the VM, for the admin overview (D-052): the site release
 * (the deploy script names each release folder `<sha>-<UTC yyyymmddHHMMSS>`
 * and server.js runs inside it), the systemd services, the autodeploy status
 * file (D-024; the site runs as the same user as the cron job), and every
 * scheduled job: opc's crontab and the copy of root's, joined with the run
 * recorder's status files (parent tools/cron). Read-only; nothing here can change the server. Off the
 * VM all come back null (see ADMIN_FIXTURE_DIR in lib/admin-vm for local checks).
 */
export const dynamic = "force-dynamic";

const run = promisify(execFile);
const SERVICES = [
  ["aggiermp", "API"],
  ["aggiesbp-summary-worker", "Admin worker"],
  ["aggiesbp-web", "Website"],
  ["nginx", "nginx (API)"],
  ["cloudflared", "Cloudflare Tunnel (site)"],
] as const;
const MAX_RECORDER_FILES = 50;

export interface SiteStatus {
  release: { commit: string; deployedAt: string } | null;
  services: { unit: string; label: string; state: string; since: string | null }[] | null;
  autodeploy: AutodeployStatus | null;
  cron: CronOverview | null;
}

async function autodeployStatus(): Promise<SiteStatus["autodeploy"]> {
  if (!canReadVm()) return null;
  const path = vmPath("autodeploy-status.json", "AUTODEPLOY_STATUS_FILE", ".local/state/aggiesbp-autodeploy/status.json");
  const text = await readCapped(path, MAX_STATUS_BYTES);
  return text === null ? null : parseAutodeployStatus(text);
}

function releaseFrom(folder: string): SiteStatus["release"] {
  const match = /^([0-9a-f]{7,40})-(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(folder);
  if (!match) return null;
  const [, commit, y, mo, d, h, mi, s] = match;
  return { commit, deployedAt: `${y}-${mo}-${d}T${h}:${mi}:${s}Z` };
}

async function serviceStates(): Promise<SiteStatus["services"]> {
  if (process.platform !== "linux") return null;
  try {
    const { stdout } = await run(
      "systemctl",
      ["show", ...SERVICES.map(([unit]) => unit), "-p", "Id", "-p", "ActiveState", "-p", "ActiveEnterTimestamp"],
      { timeout: 5_000 },
    );
    const blocks = stdout.trim().split(/\n\s*\n/).map((block) =>
      Object.fromEntries(block.split("\n").map((line) => {
        const i = line.indexOf("=");
        return [line.slice(0, i), line.slice(i + 1)];
      })),
    );
    return SERVICES.map(([unit, label]) => {
      const info = blocks.find((block) => block.Id === `${unit}.service`) ?? {};
      const since = info.ActiveEnterTimestamp ? new Date(info.ActiveEnterTimestamp) : null;
      return {
        unit,
        label,
        state: info.ActiveState || "unknown",
        since: since && !Number.isNaN(since.getTime()) ? since.toISOString() : null,
      };
    });
  } catch (error) {
    console.error("[admin] systemctl failed:", error);
    return null;
  }
}

/** opc's crontab; root's is unreadable here, so root jobs come from recorder files. */
async function crontabText(): Promise<{ text: string; error: string | null }> {
  const fixture = fixtureDir();
  if (fixture) {
    const text = await readCapped(vmPath("crontab.txt", "", ""), MAX_CRONTAB_BYTES);
    return text === null ? { text: "", error: "No crontab.txt in the fixture folder." } : { text, error: null };
  }
  try {
    const { stdout } = await run("crontab", ["-l"], { timeout: 5_000, maxBuffer: MAX_CRONTAB_BYTES });
    return { text: stdout, error: null };
  } catch (error) {
    const stderr = String((error as { stderr?: unknown }).stderr ?? "");
    if (/no crontab for/i.test(stderr)) return { text: "", error: null };
    // A sandboxed service may not be allowed to run the setuid crontab binary;
    // `crontab -l > ~/.local/state/aggiesbp-cron/crontab.txt` after each edit is the fallback.
    const snapshot = await readCapped(
      vmPath("crontab.txt", "CRONTAB_SNAPSHOT_FILE", ".local/state/aggiesbp-cron/crontab.txt"),
      MAX_CRONTAB_BYTES,
    );
    if (snapshot !== null) return { text: snapshot, error: null };
    console.error("[admin] crontab -l failed:", error);
    return { text: "", error: "Could not read the crontab." };
  }
}

async function recorderStatuses(): Promise<CronRunStatus[]> {
  const dir = vmPath("cron", "CRON_RUN_STATE_DIR", ".local/state/aggiesbp-cron");
  const statuses = await Promise.all(
    (await jsonFiles(dir, MAX_RECORDER_FILES)).map(async (path) => {
      const text = await readCapped(path, MAX_RUN_STATUS_BYTES);
      const status = text === null ? null : parseCronRunStatus(text);
      // The file name and the name inside must agree, or the file is ignored.
      return status && `${status.name}.json` === basename(path) ? status : null;
    }),
  );
  return statuses.filter((status): status is CronRunStatus => status !== null);
}

/**
 * Root's crontab, which holds the VM's jobs. opc cannot read it, so a root
 * cron job copies it here every 5 minutes (parent docs/manual-setup.md).
 */
async function rootCrontabCopy(): Promise<string> {
  const path = vmPath("root-crontab.txt", "ROOT_CRONTAB_COPY", ".local/state/aggiesbp-cron/root-crontab.txt");
  return (await readCapped(path, MAX_CRONTAB_BYTES)) ?? "";
}

async function cronOverview(autodeploy: AutodeployStatus | null): Promise<SiteStatus["cron"]> {
  if (!canReadVm()) return null;
  const [{ text, error }, rootText, recorders] = await Promise.all([
    crontabText(),
    rootCrontabCopy(),
    recorderStatuses(),
  ]);
  return {
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    jobs: buildCronJobs({
      entries: parseCrontabs([text, rootText]),
      recorders,
      autodeploy,
      now: new Date(),
      isAlive: processAlive,
    }),
    error,
  };
}

/** Under `next dev` with a fixture folder: release and services from site.json. */
async function fixtureSite(): Promise<Pick<SiteStatus, "release" | "services"> | null> {
  if (!fixtureDir()) return null;
  const text = await readCapped(vmPath("site.json", "", ""), 16 * 1024);
  if (!text) return { release: null, services: null };
  try {
    const data = JSON.parse(text) as Pick<SiteStatus, "release" | "services">;
    return { release: data.release ?? null, services: data.services ?? null };
  } catch {
    return { release: null, services: null };
  }
}

export async function GET(request: Request) {
  const gate = await authorizeAdmin(request);
  if (!gate.ok) {
    return NextResponse.json({ detail: gate.message }, { status: gate.status, headers: { "Cache-Control": "no-store" } });
  }
  const autodeploy = await autodeployStatus();
  const [services, cron, fixture] = await Promise.all([serviceStates(), cronOverview(autodeploy), fixtureSite()]);
  const status: SiteStatus = {
    release: fixture ? fixture.release : releaseFrom(basename(process.cwd())),
    services: fixture ? fixture.services : services,
    autodeploy,
    cron,
  };
  return NextResponse.json(status, { headers: { "Cache-Control": "no-store" } });
}

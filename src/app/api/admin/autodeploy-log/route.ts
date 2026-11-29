import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/admin-gate";
import { canReadVm, readTail, redactLogLine, vmPath } from "@/lib/admin-vm";

/**
 * The end of the VM's autodeploy log (parent tools/deploy, D-024), for the
 * admin Overview's "Show autodeploy log". Loaded only when an admin opens it.
 * Read-only; tokens and credentials are redacted line by line.
 */
export const dynamic = "force-dynamic";

const MAX_BYTES = 16 * 1024;
const MAX_LINES = 60;

export interface AutodeployLog {
  lines: string[] | null;
  modifiedAt: string | null;
}

export async function GET(request: Request) {
  const gate = await authorizeAdmin(request);
  if (!gate.ok) {
    return NextResponse.json({ detail: gate.message }, { status: gate.status, headers: { "Cache-Control": "no-store" } });
  }
  let log: AutodeployLog = { lines: null, modifiedAt: null };
  if (canReadVm()) {
    const tail = await readTail(vmPath("autodeploy.log", "AUTODEPLOY_LOG_FILE", "logs/aggiesbp-autodeploy.log"), MAX_BYTES);
    if (tail) log = { lines: tail.lines.slice(-MAX_LINES).map(redactLogLine), modifiedAt: tail.modifiedAt };
  }
  return NextResponse.json(log, { headers: { "Cache-Control": "no-store" } });
}

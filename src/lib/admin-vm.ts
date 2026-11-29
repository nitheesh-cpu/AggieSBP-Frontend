/**
 * Server-only file access for the admin routes that read the VM (D-052):
 * size-capped reads, log tails, and the dev-only fixture folder. Nothing
 * here writes.
 *
 * ADMIN_FIXTURE_DIR (only under `next dev`) points the routes at a local
 * folder instead of the VM, so the Overview can be checked on a laptop:
 *   crontab.txt, cron/<name>.json, autodeploy-status.json, autodeploy.log, site.json
 */
// Server only: imported by route handlers, never by a "use client" module.
import { open, readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export function fixtureDir(): string | null {
  if (process.env.NODE_ENV !== "development") return null;
  return process.env.ADMIN_FIXTURE_DIR?.trim() || null;
}

/** True on the VM, or locally with a fixture folder. */
export function canReadVm(): boolean {
  return process.platform === "linux" || fixtureDir() !== null;
}

export function vmPath(fixtureName: string, envName: string, defaultPath: string): string {
  // Runtime paths on the VM: keep Next's file tracing out of them, or the
  // standalone build traces the whole project.
  const fixture = fixtureDir();
  if (fixture) return join(/*turbopackIgnore: true*/ fixture, fixtureName);
  return process.env[envName]?.trim() || join(/*turbopackIgnore: true*/ homedir(), defaultPath);
}

function missing(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException).code;
  return code === "ENOENT" || code === "ENOTDIR";
}

/** The first `max + 1` bytes of a file (so callers can reject oversized ones); null when absent. */
export async function readCapped(path: string, max: number): Promise<string | null> {
  let file;
  try {
    file = await open(path, "r");
    const buffer = Buffer.alloc(max + 1);
    const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
    return buffer.subarray(0, bytesRead).toString("utf8");
  } catch (error) {
    if (!missing(error)) console.error(`[admin] could not read ${path}:`, error);
    return null;
  } finally {
    await file?.close();
  }
}

/** The last `max` bytes of a file as whole lines, and when it last changed; null when absent. */
export async function readTail(
  path: string,
  max: number,
): Promise<{ lines: string[]; modifiedAt: string } | null> {
  let file;
  try {
    file = await open(path, "r");
    const { size, mtime } = await file.stat();
    const start = Math.max(0, size - max);
    const buffer = Buffer.alloc(Math.min(size, max));
    const { bytesRead } = await file.read(buffer, 0, buffer.length, start);
    const lines = buffer.subarray(0, bytesRead).toString("utf8").split(/\r?\n/);
    if (start > 0) lines.shift(); // a partial first line
    if (lines.at(-1) === "") lines.pop();
    return { lines, modifiedAt: mtime.toISOString() };
  } catch (error) {
    if (!missing(error)) console.error(`[admin] could not read ${path}:`, error);
    return null;
  } finally {
    await file?.close();
  }
}

/** Names of `*.json` files in a folder, at most `limit`; empty when the folder is absent. */
export async function jsonFiles(dir: string, limit: number): Promise<string[]> {
  try {
    const names = await readdir(dir);
    return names
      .filter((name) => /^[a-z0-9][a-z0-9-]{0,39}\.json$/.test(name))
      .sort()
      .slice(0, limit)
      .map((name) => join(/*turbopackIgnore: true*/ dir, name));
  } catch (error) {
    if (!missing(error)) console.error(`[admin] could not list ${dir}:`, error);
    return [];
  }
}

/** Whether a process exists; EPERM means it exists but belongs to another user (root jobs). */
export function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** Hides credentials that can show up in deploy or job logs. */
export function redactLogLine(line: string): string {
  return line
    .replace(/(authorization:\s*(?:bearer|token|basic)\s+)\S+/gi, "$1***")
    .replace(/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}/g, "***")
    .replace(/\bgithub_pat_[A-Za-z0-9_]{20,}/g, "***")
    .replace(/(https?:\/\/)[^/\s:@]+:[^/\s@]+@/g, "$1***@")
    .replace(/\b([A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD)[A-Z0-9_]*=)\S+/g, "$1***")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
    .slice(0, 500);
}

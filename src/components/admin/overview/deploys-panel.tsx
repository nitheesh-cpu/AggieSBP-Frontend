"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { AdminError, StatusBadge } from "@/components/admin/admin-ui";
import {
  getAutodeployLog,
  type AutodeploySide,
  type AutodeployStatus,
  type DeployHistoryEntry,
} from "@/lib/admin-api";
import { CommitLink, REPO_URLS, RelativeTime, panel, panelHeading, type Repo } from "./shared";

const SIDES = [
  ["Site", "frontend"],
  ["API", "backend"],
] as const;

const OK_STATES = ["up_to_date", "deployed"];

function Side({ label, repo, side, now }: { label: string; repo: Repo; side: AutodeploySide | null; now: number }) {
  if (!side) {
    return (
      <div className="px-4 py-3 text-sm">
        <p className="font-medium text-text-heading">{label}</p>
        <p className="mt-0.5 text-xs text-text-muted">Autodeploy has not checked this side yet.</p>
      </div>
    );
  }
  const behind = side.commit && side.live && side.commit !== side.live && !OK_STATES.includes(side.state);
  const pendingCount = Math.max(side.pendingTotal, side.pending.length);
  return (
    <div className="space-y-2 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-medium text-text-heading">{label}</span>
        {side.live && <CommitLink repo={repo} commit={side.live} />}
        <StatusBadge status={side.state} />
        {side.since && !OK_STATES.includes(side.state) && (
          <span className="text-xs text-text-muted">
            since <RelativeTime value={side.since} now={now} />
          </span>
        )}
      </div>
      {(side.liveSubject || side.lastDeploy) && (
        <p className="min-w-0 text-xs text-text-muted">
          {side.liveSubject && <span className="break-words text-text-body">{side.liveSubject}</span>}
          {side.liveSubject && side.lastDeploy && " · "}
          {side.lastDeploy && (
            <>
              deployed <RelativeTime value={side.lastDeploy.at} now={now} />
            </>
          )}
        </p>
      )}
      {side.message && !OK_STATES.includes(side.state) && (
        <p className="rounded-lg border border-border bg-raised px-3 py-2 text-xs text-text-body">{side.message}</p>
      )}
      {behind && (
        <div className="space-y-1.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-muted">
            <span>
              {pendingCount > 0
                ? `${pendingCount} ${pendingCount === 1 ? "commit" : "commits"} waiting`
                : "Newer commit waiting"}
            </span>
            {side.ci && (
              <span>
                · CI <span className="text-text-body">{side.ci}</span>
              </span>
            )}
            <span aria-hidden="true">·</span>
            <a
              href={`${REPO_URLS[repo]}/compare/${side.live}...${side.commit}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-text-heading underline-offset-4 hover:underline"
            >
              Compare <ExternalLink aria-hidden="true" className="size-3" />
            </a>
          </p>
          {side.pending.length > 0 ? (
            <ul className="space-y-0.5 text-xs">
              {side.pending.map((commit) => (
                <li key={commit.sha} className="flex min-w-0 gap-2">
                  <CommitLink repo={repo} commit={commit.sha} />
                  <span className="min-w-0 truncate text-text-body">{commit.subject ?? ""}</span>
                </li>
              ))}
              {pendingCount > side.pending.length && (
                <li className="text-text-muted">and {pendingCount - side.pending.length} more</li>
              )}
            </ul>
          ) : (
            <p className="text-xs text-text-muted">
              Newest <CommitLink repo={repo} commit={side.commit!} />
            </p>
          )}
        </div>
      )}
    </div>
  );
}

const RESULT: Record<DeployHistoryEntry["state"], string> = {
  deployed: "deployed",
  failed: "failed",
  needs_attention: "needs_attention",
};

function History({ entries, now }: { entries: DeployHistoryEntry[]; now: number }) {
  if (entries.length === 0) {
    return <p className="px-4 py-3 text-xs text-text-muted">No deploys recorded yet.</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {entries.slice(0, 10).map((entry) => (
        <li
          key={`${entry.side}-${entry.commit}-${entry.at}`}
          className="grid grid-cols-[2.5rem_4.5rem_minmax(0,1fr)_auto] items-center gap-x-2 px-4 py-1.5 text-xs"
          title={entry.message ?? undefined}
        >
          <span className="text-text-muted">{entry.side === "frontend" ? "Site" : "API"}</span>
          <CommitLink repo={entry.side} commit={entry.commit} />
          <span className="min-w-0 truncate text-text-body">{entry.subject ?? entry.message ?? ""}</span>
          <span className="flex items-center gap-2 justify-self-end">
            {entry.state !== "deployed" && <StatusBadge status={RESULT[entry.state]} />}
            <span className="whitespace-nowrap text-text-muted">
              <RelativeTime value={entry.at} now={now} />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function LogTail() {
  const [state, setState] = useState<
    | { phase: "idle" | "loading" }
    | { phase: "done"; lines: string[] | null; modifiedAt: string | null }
    | { phase: "error"; message: string }
  >({ phase: "idle" });

  async function load() {
    setState({ phase: "loading" });
    try {
      const log = await getAutodeployLog();
      setState({ phase: "done", ...log });
    } catch (error) {
      setState({ phase: "error", message: error instanceof Error ? error.message : "Could not load the log." });
    }
  }

  return (
    <details
      className="group border-t border-border"
      onToggle={(event) => {
        if (event.currentTarget.open && state.phase !== "loading") void load();
      }}
    >
      <summary className="cursor-pointer list-none px-4 py-2.5 text-xs font-medium text-text-heading hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">Show autodeploy log</span>
        <span className="hidden group-open:inline">Hide autodeploy log</span>
      </summary>
      <div className="px-4 pb-3">
        {state.phase === "loading" && <p className="text-xs text-text-muted">Loading the log…</p>}
        {state.phase === "error" && <AdminError message={state.message} />}
        {state.phase === "done" &&
          (state.lines === null ? (
            <p className="text-xs text-text-muted">The log is only available on the server.</p>
          ) : (
            <pre className="max-h-80 overflow-auto rounded-lg border border-border bg-raised p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-text-body">
              {state.lines.join("\n") || "The log is empty."}
            </pre>
          ))}
      </div>
    </details>
  );
}

export function DeploysPanel({
  status,
  available,
  now,
}: {
  /** undefined while loading; null when autodeploy has not reported. */
  status: AutodeployStatus | null | undefined;
  /** False when the site is not running on the VM. */
  available: boolean;
  now: number;
}) {
  return (
    <section id="deploys" className={`${panel} scroll-mt-4`} aria-labelledby="deploys-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
        <h2 id="deploys-heading" className={panelHeading}>
          Deploys
        </h2>
        {status && (
          <span className="flex items-center gap-2 text-xs text-text-muted">
            checked <RelativeTime value={status.checkedAt} now={now} />
            {status.paused ? <StatusBadge status="paused" /> : status.stale ? <StatusBadge status="stale" /> : null}
          </span>
        )}
      </div>
      {status === undefined ? (
        <p className="border-t border-border px-4 py-3 text-sm text-text-muted">Checking deploys…</p>
      ) : status === null ? (
        <p className="border-t border-border px-4 py-3 text-sm text-text-muted">
          {available ? "Autodeploy has not reported yet." : "Deploy status is only available on the server."}
        </p>
      ) : (
        <>
          {status.stale && (
            <p className="border-t border-border px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
              No run in the last 15 minutes. Check the cron job on the VM.
            </p>
          )}
          <div className="divide-y divide-border border-t border-border">
            {SIDES.map(([label, repo]) => (
              <Side key={repo} label={label} repo={repo} side={status[repo]} now={now} />
            ))}
          </div>
          <h3 className="border-t border-border px-4 pt-3 pb-1 text-sm font-medium text-text-heading">Recent deploys</h3>
          <History entries={status.history} now={now} />
          <LogTail />
        </>
      )}
    </section>
  );
}

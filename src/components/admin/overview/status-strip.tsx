"use client";

import Link from "@/components/app-link";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { AttentionItem } from "@/lib/admin-attention";
import type { AutodeploySide, AutodeployStatus, OperationsHealth } from "@/lib/admin-api";
import { Dot, RelativeTime, panel } from "./shared";

type Tone = "good" | "bad" | "warn" | "idle";

function healthTone(status: string | undefined): Tone {
  if (!status) return "idle";
  if (status === "healthy") return "good";
  if (status === "unavailable" || status === "failed") return "bad";
  return "warn";
}

function deployTone(side: AutodeploySide | null | undefined): Tone {
  if (!side) return "idle";
  if (side.state === "up_to_date" || side.state === "deployed") return "good";
  if (side.state === "failed" || side.state === "needs_attention") return "bad";
  return "warn";
}

function Item({ tone, label, children }: { tone: Tone; label: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <Dot tone={tone} />
      <dt className="text-text-body">{label}</dt>
      <dd className="min-w-0 break-words text-text-muted">{children}</dd>
    </div>
  );
}

const ICONS = {
  error: <CircleAlert aria-hidden="true" strokeWidth={1.5} className="size-4 shrink-0 text-red-700 dark:text-red-300" />,
  warning: <TriangleAlert aria-hidden="true" strokeWidth={1.5} className="size-4 shrink-0 text-amber-700 dark:text-amber-300" />,
  info: <Info aria-hidden="true" strokeWidth={1.5} className="size-4 shrink-0 text-text-muted" />,
};

export function StatusStrip({
  health,
  autodeploy,
  release,
  items,
  loaded,
  now,
}: {
  health: OperationsHealth | undefined;
  autodeploy: AutodeployStatus | null | undefined;
  release: { commit: string } | null | undefined;
  items: AttentionItem[];
  loaded: boolean;
  now: number;
}) {
  const workerStatus = health?.worker.status;
  return (
    <section className={`${panel} px-4 py-3`} aria-label="Status">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4 xl:flex xl:flex-wrap xl:gap-x-7">
        <Item tone={health ? "good" : "idle"} label="API">
          {health ? health.api.version : "—"}
        </Item>
        <Item tone={healthTone(health?.database.status)} label="Database">
          {health?.database.status.replaceAll("_", " ") ?? "—"}
        </Item>
        <Item tone={healthTone(health?.redis.status)} label="Redis">
          {health?.redis.status.replaceAll("_", " ") ?? "—"}
        </Item>
        <Item tone={workerStatus === "not_configured" ? "idle" : healthTone(workerStatus)} label="Worker">
          {workerStatus?.replaceAll("_", " ") ?? "—"}
        </Item>
        <Item tone={deployTone(autodeploy?.frontend)} label="Site">
          <span className="font-mono">{release?.commit.slice(0, 7) ?? autodeploy?.frontend?.live ?? "—"}</span>
        </Item>
        <Item tone={deployTone(autodeploy?.backend)} label="API code">
          <span className="font-mono">{autodeploy?.backend?.live ?? "—"}</span>
        </Item>
        <Item
          tone={!autodeploy ? "idle" : autodeploy.stale ? "warn" : autodeploy.paused ? "warn" : "good"}
          label="Autodeploy"
        >
          {autodeploy ? (
            autodeploy.paused ? (
              "paused"
            ) : (
              <RelativeTime value={autodeploy.checkedAt} now={now} />
            )
          ) : (
            "—"
          )}
        </Item>
      </dl>

      <div className="mt-3 border-t border-border pt-3">
        {!loaded ? (
          <p className="text-sm text-text-muted">Checking everything…</p>
        ) : items.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-text-muted">
            <CircleCheck aria-hidden="true" strokeWidth={1.5} className="size-4 text-emerald-700 dark:text-emerald-300" />
            Nothing needs attention
          </p>
        ) : (
          <ul aria-label="Needs attention" className="grid gap-x-6 gap-y-1.5 text-sm lg:grid-cols-2">
            {items.map((item) => (
              <li key={item.id} className="flex min-w-0 items-start gap-2">
                <span className="mt-0.5">{ICONS[item.level]}</span>
                {item.href ? (
                  item.href.startsWith("#") ? (
                    <a href={item.href} className="min-w-0 break-words text-text-body underline-offset-4 hover:underline">
                      {item.text}
                    </a>
                  ) : (
                    <Link href={item.href} className="min-w-0 break-words text-text-body underline-offset-4 hover:underline">
                      {item.text}
                    </Link>
                  )
                ) : (
                  <span className="min-w-0 break-words text-text-body">{item.text}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

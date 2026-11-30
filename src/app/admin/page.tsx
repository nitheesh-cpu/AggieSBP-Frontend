"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdmin } from "@/components/admin/admin-shell";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { CronJobsPanel } from "@/components/admin/overview/cron-jobs-panel";
import { DataPanel } from "@/components/admin/overview/data-panel";
import { DeploysPanel } from "@/components/admin/overview/deploys-panel";
import { ServicesPanel } from "@/components/admin/overview/services-panel";
import { RelativeTime, settled } from "@/components/admin/overview/shared";
import { StatusStrip } from "@/components/admin/overview/status-strip";
import { attentionItems } from "@/lib/admin-attention";
import {
  AdminAuthError,
  getCronMonitors,
  getDataFreshness,
  getGpaRun,
  getOperationsHealth,
  getSiteStatus,
} from "@/lib/admin-api";

async function fetchOverview() {
  return Promise.allSettled([
    getCronMonitors(),
    getOperationsHealth(),
    getDataFreshness(),
    getGpaRun(),
    getSiteStatus(),
  ]);
}

export default function AdminOverview() {
  const { signOut, counts, refreshCounts } = useAdmin();
  const [snapshot, setSnapshot] =
    useState<Awaited<ReturnType<typeof fetchOverview>>>();
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const results = await fetchOverview();
      if (
        results.some(
          (result) =>
            result.status === "rejected" &&
            result.reason instanceof AdminAuthError,
        )
      ) {
        signOut();
        return;
      }
      setSnapshot(results);
      setLoadedAt(Date.now());
      setNow(Date.now());
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [signOut]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 30000);
    // Keep "4 min ago" honest between loads.
    const clock = window.setInterval(() => setNow(Date.now()), 15000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(clock);
    };
  }, [load]);

  const [monitorResult, healthResult, freshnessResult, gpaResult, siteResult] =
    snapshot ?? [];
  const health = settled(healthResult);
  const site = settled(siteResult);
  const gpa = settled(gpaResult);
  const monitors = settled(monitorResult);
  const autodeploy = site ? (site.autodeploy ?? null) : undefined;
  const cron = site ? (site.cron ?? null) : undefined;

  const items = useMemo(
    () =>
      snapshot
        ? attentionItems({
            now,
            health,
            services: site?.services,
            autodeploy,
            jobs: cron?.jobs,
            monitors: monitors?.status === "ok" ? monitors.monitors : undefined,
            gpa,
            counts,
          })
        : [],
    [snapshot, now, health, site, autodeploy, cron, monitors, gpa, counts],
  );

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Operations"
        description="Health, deploys and scheduled jobs on the VM. Refreshes every 30 seconds while this page is visible."
        actions={
          <>
            {loadedAt && (
              <span className="text-xs text-text-muted">
                Updated <RelativeTime value={new Date(loadedAt).toISOString()} now={now} />
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => {
                void load();
                refreshCounts();
              }}
            >
              <RefreshCw
                aria-hidden="true"
                className={busy ? "animate-spin motion-reduce:animate-none" : ""}
              />
              {busy ? "Refreshing…" : "Refresh"}
            </Button>
          </>
        }
      />

      <StatusStrip
        health={health}
        autodeploy={autodeploy}
        release={site?.release}
        items={items}
        loaded={snapshot !== undefined}
        now={now}
      />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-4">
          <DeploysPanel
            status={siteResult?.status === "rejected" ? null : autodeploy}
            available={Boolean(site?.services)}
            now={now}
          />
          <ServicesPanel status={site} failed={siteResult?.status === "rejected"} now={now} />
          <DataPanel freshness={freshnessResult} gpa={gpaResult} />
        </div>
        <CronJobsPanel
          cron={siteResult?.status === "rejected" ? null : cron}
          monitorResult={monitorResult}
          gpa={gpa}
          siteFailed={siteResult?.status === "rejected"}
          now={now}
        />
      </div>
    </div>
  );
}

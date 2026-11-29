"use client";

import { StatusBadge } from "@/components/admin/admin-ui";
import type { SiteStatus } from "@/lib/admin-api";
import { CommitLink, RelativeTime, panel, panelHeading } from "./shared";

/** systemd's ActiveState in the badge's words. */
function serviceStatus(state: string) {
  if (state === "active") return "healthy";
  if (state === "failed") return "failed";
  if (state === "inactive") return "stopped";
  return state;
}

export function ServicesPanel({
  status,
  failed,
  now,
}: {
  status: SiteStatus | undefined;
  failed: boolean;
  now: number;
}) {
  return (
    <section id="services" className={`${panel} scroll-mt-4`} aria-labelledby="services-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
        <h2 id="services-heading" className={panelHeading}>
          Server
        </h2>
        {status?.release && (
          <span className="text-xs text-text-muted">
            Site release <CommitLink repo="frontend" commit={status.release.commit} /> ·{" "}
            <RelativeTime value={status.release.deployedAt} now={now} />
          </span>
        )}
      </div>
      {!status ? (
        <p className="border-t border-border px-4 py-3 text-sm text-text-muted">
          {failed ? "Server status unavailable." : "Checking the server…"}
        </p>
      ) : !status.services ? (
        <p className="border-t border-border px-4 py-3 text-sm text-text-muted">
          Service states are only available on the server.
        </p>
      ) : (
        <dl className="grid border-t border-border sm:grid-cols-2">
          {status.services.map((service) => (
            <div
              key={service.unit}
              className="flex min-w-0 items-center justify-between gap-3 border-b border-border px-4 py-2 text-sm sm:odd:border-r"
            >
              <dt className="min-w-0 truncate text-text-body">{service.label}</dt>
              <dd className="flex shrink-0 items-center gap-2 text-xs text-text-muted">
                {service.state === "active" && service.since && <RelativeTime value={service.since} now={now} />}
                <StatusBadge status={serviceStatus(service.state)} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

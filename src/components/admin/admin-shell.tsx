"use client";

import Link from "@/components/app-link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AdminAuthError,
  checkAdminAccess,
  getInstructorLinks,
  getPendingSummaries,
  getProfessorMerges,
} from "@/lib/admin-api";

/** Pages that use the whole screen width; the rest keep a reading width. */
const WIDE_PAGES = new Set(["/admin", "/admin/merges", "/admin/instructors"]);

/** What waits for a person, shown on the nav tabs and the Overview. Undefined while loading or unavailable. */
export interface AdminCounts {
  merges?: number;
  links?: number;
  conflicts?: number;
  summaries?: number;
}

const NAV: [href: string, label: string, count?: (c: AdminCounts) => number | undefined][] = [
  ["/admin", "Overview"],
  ["/admin/merges", "Merges", (c) => c.merges],
  ["/admin/instructors", "Instructor links", (c) =>
    c.links === undefined ? undefined : c.links + (c.conflicts ?? 0)],
  ["/admin/summaries", "Summaries", (c) => c.summaries],
  ["/admin/jobs", "Run history"],
  ["/admin/seat-alerts", "Seat alerts"],
  ["/admin/cache", "Cache"],
];

async function loadCounts(): Promise<AdminCounts> {
  const [merges, links, summaries] = await Promise.allSettled([
    getProfessorMerges(),
    getInstructorLinks({ tab: "proposed", limit: 1 }),
    getPendingSummaries(),
  ]);
  if (
    [merges, links, summaries].some(
      (r) => r.status === "rejected" && r.reason instanceof AdminAuthError,
    )
  ) {
    throw new AdminAuthError("Sign-in expired.");
  }
  return {
    merges:
      merges.status === "fulfilled"
        ? merges.value.filter((m) => m.status === "proposed").length
        : undefined,
    links: links.status === "fulfilled" ? links.value.counts.proposed : undefined,
    conflicts: links.status === "fulfilled" ? links.value.counts.conflict : undefined,
    summaries:
      summaries.status === "fulfilled" ? summaries.value.professors.length : undefined,
  };
}

/** Cloudflare Access's sign-out endpoint on this site (D-052). */
const ACCESS_LOGOUT_URL = "/cdn-cgi/access/logout";

type Access =
  | { state: "checking" }
  | { state: "ok" }
  | { state: "expired" }
  | { state: "error"; message: string };

const AdminContext = createContext<{
  /** Pages call this when a request comes back 401/403: the Access sign-in expired. */
  signOut: () => void;
  counts: AdminCounts;
  /** Reload the review counts, e.g. after merging or rebuilding. */
  refreshCounts: () => void;
} | null>(null);
export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) throw new Error("Admin authentication is required.");
  return context;
}

/**
 * Cloudflare Access signs admins in before this page loads (D-052); there is
 * no key to type. This only confirms the server accepts the sign-in, and
 * shows what to do when it has expired.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [access, setAccess] = useState<Access>({ state: "checking" });
  const signOut = useCallback(() => setAccess({ state: "expired" }), []);
  const [counts, setCounts] = useState<AdminCounts>({});
  const countsInFlight = useRef(false);
  const refreshCounts = useCallback(() => {
    if (countsInFlight.current) return;
    countsInFlight.current = true;
    loadCounts()
      .then(setCounts)
      .catch((e: unknown) => {
        if (e instanceof AdminAuthError) signOut();
      })
      .finally(() => {
        countsInFlight.current = false;
      });
  }, [signOut]);

  useEffect(() => {
    if (access.state !== "ok") return;
    refreshCounts();
    const timer = window.setInterval(() => {
      if (!document.hidden) refreshCounts();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [access.state, refreshCounts]);

  useEffect(() => {
    // A recorder already loaded on a public page must be removed before showing admin data.
    if (document.querySelector('script[src*="recorder.js"]')) {
      window.location.reload();
      return;
    }
    let active = true;
    void checkAdminAccess()
      .then(() => {
        if (active) setAccess({ state: "ok" });
      })
      .catch((e: unknown) => {
        if (!active) return;
        if (e instanceof AdminAuthError) setAccess({ state: "expired" });
        else
          setAccess({
            state: "error",
            message: e instanceof Error ? e.message : "Could not check admin access.",
          });
      });
    return () => {
      active = false;
    };
  }, []);

  if (access.state === "checking")
    return (
      <p className="p-8 text-sm text-text-muted">Checking admin access…</p>
    );

  const wide = access.state === "ok" && WIDE_PAGES.has(pathname);
  return (
    <main
      className={
        wide
          ? "min-h-dvh px-4 py-5 sm:px-6 lg:px-8"
          : "min-h-dvh px-4 py-8 sm:px-6"
      }
      style={{ background: "var(--app-bg-gradient)" }}
    >
      <div
        className={
          wide
            ? "mx-auto max-w-[112rem] space-y-5"
            : "mx-auto max-w-6xl space-y-6"
        }
      >
        {access.state === "ok" ? (
          <AdminContext.Provider value={{ signOut, counts, refreshCounts }}>
            <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-border pb-3 lg:flex-nowrap">
              <Link
                href="/admin"
                className="shrink-0 text-lg font-semibold text-text-heading"
              >
                AggieSB+ Admin
              </Link>
              <Button variant="outline" size="sm" className="ml-auto lg:order-last" asChild>
                {/* A full page load, so Cloudflare Access can end the session. */}
                <a href={ACCESS_LOGOUT_URL}>
                  <LogOut />
                  Sign out
                </a>
              </Button>
              <nav
                aria-label="Admin"
                className="-mx-1 flex w-full gap-1 overflow-x-auto px-1 [scrollbar-width:none] lg:w-auto lg:min-w-0 lg:flex-1"
              >
                {NAV.map(([href, label, count]) => {
                  const current = pathname === href;
                  const n = count?.(counts);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={current ? "page" : undefined}
                      className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-ring ${current ? "bg-primary text-primary-foreground hover:bg-primary/90" : "text-text-body"}`}
                    >
                      {label}
                      {n !== undefined && n > 0 && (
                        <span
                          className={`rounded-full px-1.5 font-mono text-xs leading-5 ${current ? "bg-primary-foreground/20" : "bg-raised text-text-heading"}`}
                        >
                          <span className="sr-only">, </span>
                          {n.toLocaleString()}
                          <span className="sr-only"> to review</span>
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </header>
            {children}
          </AdminContext.Provider>
        ) : (
          <section className="mx-auto mt-12 max-w-sm space-y-4 rounded-xl border border-border bg-card p-6">
            <h1 className="text-xl font-medium text-text-heading">
              {access.state === "expired" ? "Sign in again" : "Admin unavailable"}
            </h1>
            <p role="alert" className="text-sm text-text-body">
              {access.state === "expired"
                ? "Your admin sign-in has expired. Reload the page and sign in through Cloudflare again."
                : access.message}
            </p>
            <Button className="w-full" onClick={() => window.location.reload()}>
              Reload
            </Button>
          </section>
        )}
      </div>
    </main>
  );
}

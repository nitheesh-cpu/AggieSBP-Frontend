"use client";

import React from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/app-link";
import { Plug, X } from "lucide-react";

const STORAGE_KEY = "aggiesbp:mcp-promo:v1";
const SESSION_KEY = "aggiesbp:mcp-promo:seen-session";
const MAX_VISITS = 3;

interface PromoState {
  visits: number;
  dismissed: boolean;
}

function readState(): PromoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { visits: 0, dismissed: false };
    const parsed = JSON.parse(raw) as Partial<PromoState>;
    return {
      visits: typeof parsed.visits === "number" && parsed.visits >= 0 ? parsed.visits : 0,
      dismissed: Boolean(parsed.dismissed),
    };
  } catch {
    return { visits: 0, dismissed: false };
  }
}

function writeState(state: PromoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors (private browsing, quota).
  }
}

function isHiddenRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/mcp") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth")
  );
}

export function McpPromoToast() {
  const pathname = usePathname();
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (isHiddenRoute(pathname)) {
      setVisible(false);
      return;
    }

    const state = readState();
    if (state.dismissed) {
      setVisible(false);
      return;
    }

    let countedThisSession = false;
    try {
      countedThisSession = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      countedThisSession = false;
    }

    if (countedThisSession) {
      setVisible(state.visits <= MAX_VISITS);
      return;
    }

    if (state.visits >= MAX_VISITS) {
      setVisible(false);
      return;
    }

    const nextVisits = state.visits + 1;
    writeState({ visits: nextVisits, dismissed: false });
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage errors.
    }
    setVisible(true);
  }, [pathname]);

  const dismiss = React.useCallback(() => {
    const state = readState();
    writeState({ visits: state.visits, dismissed: true });
    setVisible(false);
  }, []);

  if (!visible || isHiddenRoute(pathname)) return null;

  return (
    <div
      role="region"
      aria-label="New feature: MCP server"
      className="fixed bottom-5 right-5 z-40 hidden w-80 rounded-xl border border-border bg-card p-4 shadow-lg lg:block"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-accent-gold/15 dark:text-accent-gold">
          <Plug strokeWidth={1.5} className="h-4 w-4" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium leading-5 text-text-heading">
              New: Connect AI agents
            </p>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss notification"
              className="-mr-1 -mt-1 rounded-md p-1 text-text-muted transition-colors hover:bg-raised hover:text-text-heading"
            >
              <X strokeWidth={1.5} className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <p className="mt-1 text-xs leading-5 text-text-body">
            Use Claude, ChatGPT, or Cursor to compare professors, check syllabi, and build conflict-free schedules.
          </p>
          <div className="mt-3 flex items-center gap-3">
            <Link
              href="/mcp"
              prefetch={false}
              onClick={dismiss}
              className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Set up MCP
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="text-xs text-text-muted transition-colors hover:text-text-heading"
            >
              Not now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

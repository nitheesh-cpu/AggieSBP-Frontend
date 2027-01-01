"use client";

import { useId, useState } from "react";
import { track, type McpClient } from "@/lib/analytics";

export type SetupMode = {
  id: string;
  label: string;
  /** The selected mode represents a different app for analytics. */
  analyticsClient?: McpClient;
  /** Setup steps, rendered on the server. */
  content: React.ReactNode;
};

export type ClientOption = {
  id: McpClient;
  label: string;
  icon: React.ReactNode;
  /** Two or more modes show a toggle (for example install link or by hand). */
  modes: SetupMode[];
};

/** App tiles; the picked app's steps show below, with an optional mode toggle. */
export function ClientPicker({ options }: { options: ClientOption[] }) {
  const [pickedId, setPickedId] = useState(options[0]?.id);
  const [modeByClient, setModeByClient] = useState<Record<string, string>>({});
  const panelId = useId();

  const picked = options.find((o) => o.id === pickedId) ?? options[0];
  if (!picked) return null;
  const modeId = modeByClient[picked.id] ?? picked.modes[0]?.id;
  const mode = picked.modes.find((m) => m.id === modeId) ?? picked.modes[0];

  return (
    <div className="space-y-4">
      <div role="group" aria-label="AI app" className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
        {options.map((o) => {
          const selected = o.id === picked.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={selected}
              aria-controls={panelId}
              onClick={() => {
                if (!selected) {
                  const savedMode = o.modes.find((item) => item.id === modeByClient[o.id]);
                  track("mcp-setup", { client: savedMode?.analyticsClient ?? o.id, method: "pick" });
                }
                setPickedId(o.id);
              }}
              className={`flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-xl border px-2 py-2 text-sm font-medium transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:min-h-[88px] sm:py-4 ${
                selected
                  ? "border-accent bg-raised text-text-heading ring-1 ring-accent"
                  : "border-border bg-raised/60 text-text-body hover:border-border-strong hover:text-text-heading"
              }`}
            >
              <span className="flex h-7 w-7 items-center justify-center">{o.icon}</span>
              <span className="text-center leading-tight">{o.label}</span>
            </button>
          );
        })}
      </div>

      {picked.modes.length > 1 && (
        <div
          role="group"
          aria-label={`${picked.label} setup method`}
          className="grid rounded-xl border border-border bg-raised p-1"
          style={{ gridTemplateColumns: `repeat(${picked.modes.length}, minmax(0, 1fr))` }}
        >
          {picked.modes.map((m) => {
            const selected = m.id === mode?.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={selected}
                aria-controls={panelId}
                onClick={() => {
                  if (selected) return;
                  if (m.analyticsClient || mode?.analyticsClient) {
                    track("mcp-setup", { client: m.analyticsClient ?? picked.id, method: "pick" });
                  }
                  setModeByClient((prev) => ({ ...prev, [picked.id]: m.id }));
                }}
                className={`min-h-11 sm:min-h-10 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  selected
                    ? "bg-card text-text-heading shadow-sm"
                    : "text-text-body hover:text-text-heading"
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      )}

      <div id={panelId}>
        {mode?.content}
      </div>
    </div>
  );
}

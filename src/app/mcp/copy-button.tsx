"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { track, type McpClient } from "@/lib/analytics";

export function CopyButton({
  value,
  label = "Copy",
  client,
  size = "sm",
}: {
  value: string;
  label?: string;
  /** Reports the copy as an `mcp-setup` event for this client. */
  client?: McpClient;
  /** `md` matches the install links next to it. */
  size?: "sm" | "md";
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (client) track("mcp-setup", { client, method: "copy" });
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copied" : label}
      className={`inline-flex shrink-0 items-center rounded-md border border-border bg-card font-medium text-text-body transition-[color,border-color,transform] duration-150 hover:border-border-strong active:scale-[0.98] motion-reduce:active:scale-100 hover:text-text-heading ${
        size === "md" ? "min-h-11 gap-2 px-3.5 py-2 text-sm" : "gap-1.5 px-2.5 py-1 text-xs"
      }`}
    >
      {copied ? (
        <>
          <Check className={`${size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} text-positive`} strokeWidth={1.5} />
          Copied
        </>
      ) : (
        <>
          <Copy className={size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} strokeWidth={1.5} />
          {label}
        </>
      )}
    </button>
  );
}

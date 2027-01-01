"use client";

import { ArrowUpRight, Download } from "lucide-react";
import { track, type McpClient } from "@/lib/analytics";

/**
 * A link that hands the server config to an MCP client (`install`, a
 * cursor:// or vscode: deeplink) or opens the client's connector settings in
 * a new tab (`open`). Plain <a>, not the app Link: these leave the site.
 */
export function InstallLink({
  href,
  client,
  method,
  children,
  variant = "primary",
}: {
  href: string;
  client: McpClient;
  method: "install" | "open";
  children: React.ReactNode;
  variant?: "primary" | "secondary";
}) {
  const Icon = method === "install" ? Download : ArrowUpRight;
  const external = method === "open";
  return (
    <a
      href={href}
      onClick={() => track("mcp-setup", { client, method })}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={
        variant === "primary"
          ? "inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-sm font-medium text-accent-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          : "inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3.5 py-2 text-sm font-medium text-text-body transition-[color,border-color,transform] duration-150 active:scale-[0.98] motion-reduce:active:scale-100 hover:border-border-strong hover:text-text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      }
    >
      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      {children}
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}

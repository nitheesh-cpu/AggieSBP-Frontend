import type { Metadata } from "next";
import Link from "@/components/app-link";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { CopyButton } from "./copy-button";

const MCP_ENDPOINT = "https://mcp.aggiesbp.com/mcp";

const CLAUDE_CODE_COMMAND = `claude mcp add --transport http aggiesbp ${MCP_ENDPOINT}`;

const CURSOR_CONFIG = JSON.stringify(
  {
    mcpServers: {
      aggiesbp: {
        url: MCP_ENDPOINT,
      },
    },
  },
  null,
  2,
);

const TOOLS = [
  {
    name: "Search courses",
    description: "Find Texas A&M courses by code, keyword, or department.",
  },
  {
    name: "Course overview & professor tradeoffs",
    description: "Course GPA, prerequisites, and term-specific instructor and seat information.",
  },
  {
    name: "Professor profile",
    description: "Ratings summary, courses taught, and grade history for an instructor.",
  },
  {
    name: "Compare professors",
    description: "Compare ratings and grade history for two to five instructors.",
  },
  {
    name: "Sections & Syllabus links",
    description: "Term sections, meeting times, CRNs, seat status, and SimpleSyllabus links.",
  },
  {
    name: "Syllabus details",
    description: "Structured syllabus information pulled from TAMU SimpleSyllabus when available.",
  },
  {
    name: "Discover easy/UCC courses",
    description: "Browse higher-GPA electives and University Core Curriculum options by category.",
  },
  {
    name: "Conflict-free schedule builder",
    description: "Generate non-overlapping section combinations that fit time preferences.",
  },
];

export const metadata: Metadata = {
  title: "MCP Server | AggieSB+",
  description:
    "Connect Claude, Cursor, or any Streamable HTTP MCP client to the read-only AggieSB+ server for Texas A&M course data, grades, sections, and syllabi.",
};

function CodeSnippet({
  title,
  code,
  note,
}: {
  title: string;
  code: string;
  note?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-raised overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <span className="text-sm font-medium text-text-heading">{title}</span>
        <CopyButton value={code} />
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-text-body">
        <code>{code}</code>
      </pre>
      {note && (
        <p className="border-t border-border px-4 py-2.5 text-xs text-text-muted">
          {note}
        </p>
      )}
    </div>
  );
}

export default function McpPage() {
  return (
    <div className="min-h-dvh bg-[var(--color-canvas)]">
      <Navigation />

      <main className="pt-20 pb-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="rounded-xl border border-border bg-card p-5 sm:p-8">
            <h1 className="mb-2 text-[32px] font-medium leading-tight text-text-heading">
              AggieSB+ MCP Server
            </h1>
            <p className="mb-6 max-w-2xl text-text-body">
              Connect Claude, Cursor, or any Model Context Protocol client to
              query Texas A&amp;M course data, historical GPA, sections,
              SimpleSyllabus links, and conflict-free schedules directly from
              your assistant. AggieSB+ is an unofficial student-built companion.
            </p>

            {/* Endpoint */}
            <section className="mb-8 rounded-lg border border-border bg-raised p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-text-heading">
                  Server endpoint (Streamable HTTP)
                </span>
                <CopyButton value={MCP_ENDPOINT} label="Copy URL" />
              </div>
              <p className="break-all font-mono text-sm text-text-body">
                {MCP_ENDPOINT}
              </p>
              <p className="mt-2 text-xs text-text-muted">
                Read-only and anonymous. No API key or AggieSB+ account required.
              </p>
            </section>

            {/* Setup */}
            <section className="mb-8 space-y-5">
              <h2 className="text-2xl font-medium text-text-heading">Setup</h2>

              <div className="space-y-4">
                <div>
                  <h3 className="mb-1.5 text-base font-medium text-text-heading">
                    Claude Desktop / Claude Web
                  </h3>
                  <p className="mb-3 text-sm text-text-body">
                    In Claude Web or Desktop Settings, open Connectors and add a
                    custom remote MCP server using the URL above.
                  </p>
                </div>

                <div>
                  <h3 className="mb-1.5 text-base font-medium text-text-heading">Claude Code</h3>
                  <CodeSnippet
                    title="Terminal command"
                    code={CLAUDE_CODE_COMMAND}
                  />
                </div>

                <div>
                  <h3 className="mb-1.5 text-base font-medium text-text-heading">
                    Cursor
                  </h3>
                  <p className="mb-3 text-sm text-text-body">
                    Add the server to{" "}
                    <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-xs text-text-heading">
                      .cursor/mcp.json
                    </code>{" "}
                    in your workspace or global Cursor MCP settings.
                  </p>
                  <CodeSnippet
                    title=".cursor/mcp.json"
                    code={CURSOR_CONFIG}
                  />
                </div>

                <div>
                  <h3 className="mb-1.5 text-base font-medium text-text-heading">ChatGPT</h3>
                  <p className="text-sm text-text-body">
                    In ChatGPT Plugins on the web, choose Add custom MCP server.
                    Paste the URL above and select No authentication. Your workspace
                    must allow custom MCP servers.
                  </p>
                </div>

                <div>
                  <h3 className="mb-1.5 text-base font-medium text-text-heading">
                    Other MCP clients
                  </h3>
                  <p className="text-sm text-text-body">
                    Add the URL above as a Streamable HTTP server with no authentication.
                  </p>
                </div>
              </div>
            </section>

            {/* Tools */}
            <section className="mb-8">
              <h2 className="mb-3 text-2xl font-medium text-text-heading">
                Available read-only tools
              </h2>
              <p className="mb-4 text-sm text-text-body">
                Every tool is read-only and returns public course catalog,
                historical grade, and section information.
              </p>
              <dl className="divide-y divide-border rounded-lg border border-border text-sm">
                {TOOLS.map((tool) => (
                  <div key={tool.name} className="grid gap-1 px-4 py-3 sm:grid-cols-[1fr_2fr] sm:gap-4">
                    <dt className="font-medium text-text-heading">{tool.name}</dt>
                    <dd className="text-text-body">{tool.description}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Privacy & data */}
            <section>
              <h2 className="mb-3 text-2xl font-medium text-text-heading">
                Privacy &amp; data notes
              </h2>
              <ul className="list-disc space-y-2 pl-6 text-sm text-text-body">
                <li>
                  No AggieSB+ account is required. Tool arguments are processed
                  to answer requests. Keep personal information out of queries.
                </li>
                <li>
                  No raw RateMyProfessors review text is returned through the
                  MCP server.
                </li>
                <li>
                  Requests are rate-limited per IP to keep the service reliable
                  for everyone.
                </li>
                <li>
                  Syllabus links and details come from Texas A&amp;M
                  SimpleSyllabus.
                </li>
                <li>
                  See our{" "}
                  <Link
                    href="/privacy"
                    className="text-text-heading underline underline-offset-4"
                  >
                    Privacy Policy
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/terms"
                    className="text-text-heading underline underline-offset-4"
                  >
                    Terms
                  </Link>{" "}
                  for details about the site and API.
                </li>
              </ul>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

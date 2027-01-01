import type { Metadata } from "next";
import Link from "@/components/app-link";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import type { McpClient } from "@/lib/analytics";
import { CopyButton } from "./copy-button";
import { InstallLink } from "./install-link";
import { ClientPicker } from "./client-picker";
import { ExampleConversation } from "./example-conversation";
import { AppLogo } from "./app-logos";
import { MoreHorizontal } from "lucide-react";

const MCP_ENDPOINT = "https://mcp.aggiesbp.com/mcp";

const SERVER_NAME = "aggiesbp";

// Claude Code: user scope makes the server available in every project.
// https://code.claude.com/docs/en/mcp
const CLAUDE_CODE_COMMAND = `claude mcp add --transport http ${SERVER_NAME} --scope user ${MCP_ENDPOINT}`;

const CURSOR_CONFIG = JSON.stringify(
  {
    mcpServers: {
      [SERVER_NAME]: {
        url: MCP_ENDPOINT,
      },
    },
  },
  null,
  2,
);

// Cursor install link: name, plus the server's own config (no name wrapper)
// as base64 JSON, URL-encoded. https://cursor.com/docs/context/mcp/install-links
const CURSOR_INSTALL_URL = `cursor://anysphere.cursor-deeplink/mcp/install?name=${SERVER_NAME}&config=${encodeURIComponent(
  Buffer.from(JSON.stringify({ url: MCP_ENDPOINT })).toString("base64"),
)}`;

// VS Code install link: vscode:mcp/install?<URL-encoded JSON with name>.
// From a web page it goes through vscode.dev/redirect, as the VS Code docs
// advise. https://code.visualstudio.com/api/extension-guides/ai/mcp
const VSCODE_SERVER = { name: SERVER_NAME, type: "http", url: MCP_ENDPOINT };
const vscodeInstallUrl = (scheme: "vscode" | "vscode-insiders") =>
  `https://${scheme === "vscode" ? "vscode.dev" : "insiders.vscode.dev"}/redirect?url=${encodeURIComponent(
    `${scheme}:mcp/install?${encodeURIComponent(JSON.stringify(VSCODE_SERVER))}`,
  )}`;
const VSCODE_COMMAND = `code --add-mcp '${JSON.stringify(VSCODE_SERVER)}'`;

// LM Studio install link, same shape as Cursor's.
// https://lmstudio.ai/docs/app/mcp/deeplink
const LM_STUDIO_INSTALL_URL = `lmstudio://add_mcp?name=${SERVER_NAME}&config=${encodeURIComponent(
  Buffer.from(JSON.stringify({ url: MCP_ENDPOINT })).toString("base64"),
)}`;

// Claude and ChatGPT have no link that fills in a custom server, so these
// open the page where you paste the URL.
const CLAUDE_CONNECTORS_URL = "https://claude.ai/customize/connectors";
const CHATGPT_PLUGINS_URL = "https://chatgpt.com/plugins";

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
  alternates: { canonical: "/mcp" },
};

function CodeSnippet({
  title,
  code,
  note,
  client,
}: {
  title: string;
  code: string;
  note?: string;
  client?: McpClient;
}) {
  return (
    <div className="rounded-lg border border-border bg-raised overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <span className="text-sm font-medium text-text-heading">{title}</span>
        <CopyButton value={code} client={client} size="md" />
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

type SetupStep = {
  title: string;
  detail: string;
  action?: React.ReactNode;
};

function ClientSetup({ steps }: { steps: SetupStep[] }) {
  return (
    <ol
      role="list"
      className="list-none space-y-5 rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      {steps.map(({ title, detail, action }, index) => (
        <li
          key={title}
          className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3.5 after:absolute after:top-10 after:-bottom-5 after:left-5 after:w-px after:bg-border last:after:hidden"
        >
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-full border border-border-strong bg-raised font-mono text-lg font-semibold leading-none text-accent"
          >
            {index + 1}
          </span>
          <div className="pt-1">
            <p className="font-semibold text-text-heading">{title}</p>
            <p className="mt-1 text-sm leading-relaxed text-text-body">{detail}</p>
            {action && <div className="mt-2.5 min-w-0">{action}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function McpPage() {
  return (
    <div className="min-h-dvh bg-[var(--color-canvas)]">
      <Navigation />

      <main className="space-y-10 pt-24 pb-16 sm:space-y-14 sm:pt-28">
        <section aria-labelledby="mcp-heading">
          <div className="wrap mx-auto max-w-4xl px-4 sm:px-6">
            <h1 id="mcp-heading" className="max-w-2xl text-balance text-[32px] font-semibold leading-tight text-text-heading sm:text-[48px]">
              Texas A&amp;M course planning in your AI assistant
            </h1>
            <p className="mt-3 max-w-xl text-text-body">
              Connect your app to AggieSB+ to compare professors, check past
              grades, and find sections that fit your schedule. No AggieSB+
              account required.
            </p>

            <section className="mt-7 space-y-3 sm:mt-9" aria-labelledby="mcp-setup-heading">
              <h2 id="mcp-setup-heading" className="text-lg font-semibold text-text-heading">Connect your app</h2>
              <ClientPicker
                options={[
                  {
                    id: "claude",
                    label: "Claude",
                    icon: <AppLogo name="claude" className="h-6 w-6" />,
                    modes: [
                      {
                        id: "connector",
                        label: "Desktop & web",
                        content: (
                          <ClientSetup
                            steps={[
                              {
                                title: "Add a custom connector",
                                detail: "In Claude on the web or in Claude Desktop, choose Add, then Add custom connector.",
                                action: <InstallLink href={CLAUDE_CONNECTORS_URL} client="claude" method="open">Open Claude connectors</InstallLink>,
                              },
                              {
                                title: "Paste the server URL",
                                detail: "Paste the AggieSB+ URL and set the sign-in method to No sign-in.",
                                action: <CopyButton value={MCP_ENDPOINT} label="Copy URL" client="claude" size="md" />,
                              },
                              {
                                title: "Save the connector",
                                detail: "Select Add. On Team and Enterprise plans, an owner adds it first under Organization settings, Connectors.",
                              },
                            ]}
                          />
                        ),
                      },
                      {
                        id: "cli",
                        label: "CLI",
                        analyticsClient: "claude-code",
                        content: (
                          <ClientSetup steps={[
                            {
                              title: "Run the Claude Code command",
                              detail: "Paste this into your terminal to add AggieSB+ for all your projects.",
                              action: <CodeSnippet title="Terminal command" code={CLAUDE_CODE_COMMAND} client="claude-code" />,
                            },
                          ]} />
                        ),
                      },
                    ],
                  },
                  {
                    id: "chatgpt",
                    label: "ChatGPT",
                    icon: <AppLogo name="chatgpt" className="h-6 w-6" />,
                    modes: [
                      {
                        id: "custom-server",
                        label: "Custom server",
                        content: (
                          <ClientSetup
                            steps={[
                              {
                                title: "Add a custom MCP server",
                                detail: "In ChatGPT on the web, select the plus button, then Add custom MCP server. Your workspace must allow custom MCP servers.",
                                action: <InstallLink href={CHATGPT_PLUGINS_URL} client="chatgpt" method="open">Open ChatGPT plugins</InstallLink>,
                              },
                              {
                                title: "Paste the server URL",
                                detail: "Paste the AggieSB+ URL and select No authentication.",
                                action: <CopyButton value={MCP_ENDPOINT} label="Copy URL" client="chatgpt" size="md" />,
                              },
                              {
                                title: "Use AggieSB+ in a chat",
                                detail: "Create the server, then type @ in a chat to select it.",
                              },
                            ]}
                          />
                        ),
                      },
                    ],
                  },
                  {
                    id: "cursor",
                    label: "Cursor",
                    icon: <AppLogo name="cursor" className="h-6 w-6" />,
                    modes: [
                      {
                        id: "install",
                        label: "One-click install",
                        content: (
                          <ClientSetup
                            steps={[
                              {
                                title: "Open the Cursor installer",
                                detail: "The install link opens Cursor with the AggieSB+ server details filled in.",
                                action: <InstallLink href={CURSOR_INSTALL_URL} client="cursor" method="install">Add to Cursor</InstallLink>,
                              },
                              { title: "Confirm the install", detail: "Review the server details and confirm in Cursor." },
                            ]}
                          />
                        ),
                      },
                      {
                        id: "manual",
                        label: "Config file",
                        content: (
                          <ClientSetup steps={[
                            {
                              title: "Add the server config",
                              detail: "Add the AggieSB+ entry to your workspace’s .cursor/mcp.json file or your global Cursor MCP settings.",
                              action: <CodeSnippet title=".cursor/mcp.json" code={CURSOR_CONFIG} client="cursor" />,
                            },
                          ]} />
                        ),
                      },
                    ],
                  },
                  {
                    id: "vscode",
                    label: "VS Code",
                    icon: <AppLogo name="vscode" className="h-6 w-6" />,
                    modes: [
                      {
                        id: "install",
                        label: "One-click install",
                        content: (
                          <ClientSetup
                            steps={[
                              {
                                title: "Open your VS Code edition",
                                detail: "Choose the edition you use to open it with the server details filled in.",
                                action: (
                                  <div className="flex flex-wrap gap-2">
                                    <InstallLink href={vscodeInstallUrl("vscode")} client="vscode" method="install">Add to VS Code</InstallLink>
                                    <InstallLink href={vscodeInstallUrl("vscode-insiders")} client="vscode-insiders" method="install" variant="secondary">Add to Insiders</InstallLink>
                                  </div>
                                ),
                              },
                              { title: "Confirm the install", detail: "Select Install in VS Code to add the server." },
                            ]}
                          />
                        ),
                      },
                      {
                        id: "cli",
                        label: "CLI",
                        content: (
                          <ClientSetup steps={[
                            {
                              title: "Run the VS Code command",
                              detail: "Paste this into your terminal to add AggieSB+ to your VS Code user settings.",
                              action: <CodeSnippet title="Terminal command" code={VSCODE_COMMAND} client="vscode" />,
                            },
                          ]} />
                        ),
                      },
                    ],
                  },
                  {
                    id: "lm-studio",
                    label: "LM Studio",
                    icon: <AppLogo name="lm-studio" className="h-6 w-6" />,
                    modes: [
                      {
                        id: "install",
                        label: "One-click install",
                        content: (
                          <ClientSetup
                            steps={[
                              {
                                title: "Open LM Studio",
                                detail: "The install link fills in the AggieSB+ server details in LM Studio 0.3.17 or later.",
                                action: <InstallLink href={LM_STUDIO_INSTALL_URL} client="lm-studio" method="install">Add to LM Studio</InstallLink>,
                              },
                            ]}
                          />
                        ),
                      },
                    ],
                  },
                  {
                    id: "other",
                    label: "Other apps",
                    icon: <MoreHorizontal className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />,
                    modes: [
                      {
                        id: "manual",
                        label: "Manual setup",
                        content: (
                          <ClientSetup
                            steps={[
                              {
                                title: "Add a remote MCP server",
                                detail: "Use the AggieSB+ URL in your app’s MCP settings. Choose Streamable HTTP with no authentication.",
                                action: <CopyButton value={MCP_ENDPOINT} label="Copy URL" client="other" size="md" />,
                              },
                            ]}
                          />
                        ),
                      },
                    ],
                  },
                ]}
              />
            </section>
          </div>
        </section>

        <section aria-labelledby="mcp-example-heading">
          <div className="wrap mx-auto max-w-4xl px-4 sm:px-6">
            <h2 id="mcp-example-heading" className="mb-3 text-2xl font-medium text-text-heading">
              Questions to try
            </h2>
            <ExampleConversation />
          </div>
        </section>

        <section aria-labelledby="mcp-manual-heading">
          <div className="wrap mx-auto max-w-4xl px-4 sm:px-6">
            <h2 id="mcp-manual-heading" className="mb-3 text-2xl font-medium text-text-heading">Manual setup</h2>
            <p className="mb-3 text-text-body">
              In any compatible app, add the AggieSB+ MCP server using Streamable HTTP with no authentication.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-raised p-4">
              <code className="min-w-0 break-all font-mono text-sm text-text-heading">{MCP_ENDPOINT}</code>
              <CopyButton value={MCP_ENDPOINT} label="Copy URL" size="md" />
            </div>
          </div>
        </section>

        <section aria-label="Available read-only tools">
          <div className="wrap mx-auto max-w-4xl px-4 sm:px-6">
              <h2 className="mb-3 text-2xl font-medium text-text-heading">
                Available read-only tools
              </h2>
              <p className="mb-4 text-sm text-text-body">
                Every tool is read-only and returns public course catalog,
                historical grade, and section information.
              </p>
              <dl className="divide-y divide-border rounded-lg border border-border bg-card text-sm">
                {TOOLS.map((tool) => (
                  <div key={tool.name} className="grid gap-1 px-4 py-3 sm:grid-cols-[1fr_2fr] sm:gap-4">
                    <dt className="font-medium text-text-heading">{tool.name}</dt>
                    <dd className="text-text-body">{tool.description}</dd>
                  </div>
                ))}
              </dl>
          </div>
        </section>

        <section aria-label="Privacy and data notes">
          <div className="wrap mx-auto max-w-4xl px-4 sm:px-6">
              <h2 className="mb-3 text-2xl font-medium text-text-heading">
                Privacy &amp; data notes
              </h2>
              <ul className="list-disc space-y-2 pl-6 text-sm text-text-body">
                <li>
                  Tool arguments are processed to answer requests. Keep personal
                  information out of queries.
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
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

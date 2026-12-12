import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  BrainCircuit,
  FileSearch,
  LockKeyhole,
  Mail,
  ScanSearch,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { Brand } from "@/components/avenor/brand";
import { ConnectionStatus } from "@/components/avenor/connection-status";
import { AuthPanel } from "@/components/avenor/auth-panel";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import {
  AgentGateTool,
  CompanyBrainTool,
  EmailTool,
  FinanceTool,
  ResearchTool,
} from "@/components/avenor/workspace-tools";
import { WORKSPACE_TOOLS, type WorkspaceTool } from "@/lib/avenor-tools";
import { cn } from "@/lib/utils";

interface ToolDefinition {
  id: WorkspaceTool;
  name: string;
  description: string;
  icon: LucideIcon;
}

const tools: ToolDefinition[] = [
  { id: "brain", name: "Company Brain", description: "Ask questions about supplied company information.", icon: BrainCircuit },
  { id: "research", name: "Research", description: "Analyze a prompt against your supplied research context.", icon: FileSearch },
  { id: "finance", name: "Financial Intelligence", description: "Inspect CSV transactions for potential duplicates.", icon: ScanSearch },
  { id: "email", name: "Email Drafts", description: "Create an editable draft for review. Nothing is sent.", icon: Mail },
  { id: "gate", name: "AgentGate", description: "Evaluate proposed actions against the demo policy.", icon: ShieldCheck },
];

function isWorkspaceTool(value: unknown): value is WorkspaceTool {
  return typeof value === "string" && (WORKSPACE_TOOLS as readonly string[]).includes(value);
}

export const Route = createFileRoute("/workspace")({
  validateSearch: (search: Record<string, unknown>): { tool: WorkspaceTool | undefined } => ({
    tool: isWorkspaceTool(search["tool"]) ? search["tool"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Workspace — AVENOR" },
      { name: "description", content: "Explore AVENOR’s browser-based Company Brain, research analysis, financial checks, email drafting, and AgentGate policy tools." },
      { property: "og:title", content: "AVENOR Workspace" },
      { property: "og:description", content: "A focused workspace for grounded analysis and governed operations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Workspace,
});

function Workspace() {
  const { tool } = Route.useSearch();
  const navigate = useNavigate({ from: "/workspace" });
  const { session, user, loading, signOut } = useAuth();
  const activeId = tool ?? "brain";
  const activeTool = tools.find((item) => item.id === activeId);
  if (!activeTool) return null;

  function renderTool() {
    switch (activeId) {
      case "brain": return <CompanyBrainTool />;
      case "research": return <ResearchTool />;
      case "finance": return <FinanceTool />;
      case "email": return <EmailTool />;
      case "gate": return <AgentGateTool />;
      default: return <CompanyBrainTool />;
    }
  }

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="border-b border-border bg-secondary lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[17rem] lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex h-[4.75rem] items-center justify-between border-b border-border px-5 lg:px-6">
          <Brand />
          <Link to="/" aria-label="Back to AVENOR home" className="grid size-9 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:text-foreground lg:hidden">
            <ArrowLeft className="size-4" />
          </Link>
        </div>
        <nav aria-label="Workspace tools" className="flex gap-2 overflow-x-auto p-4 lg:mt-4 lg:flex-col lg:overflow-visible lg:px-3">
          {tools.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeId;
            return (
              <Button
                key={item.id}
                variant="ghost"
                size="auto"
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => void navigate({ search: { tool: item.id }, replace: true })}
                className={cn(
                  "flex flex-none items-center gap-3 rounded-lg px-3 py-3 text-left text-xs font-medium whitespace-nowrap transition-colors lg:w-full",
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-background hover:text-foreground",
                )}
              >
                <Icon className="size-4" strokeWidth={1.5} /> {item.name}
              </Button>
            );
          })}
        </nav>
        <div className="mt-auto hidden px-6 pb-6 lg:block">
          <div className="border-t border-border pt-5">
            <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft className="size-3.5" /> Back to website</Link>
            <p className="mt-6 flex items-start gap-2 text-[0.68rem] leading-5 text-muted-foreground"><LockKeyhole className="mt-0.5 size-3.5 flex-none" /> Local session. Inputs are not saved or transmitted.</p>
          </div>
        </div>
      </aside>

      <main className="lg:col-start-2">
        <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 lg:px-14 lg:py-14">
          <div className="flex flex-col justify-between gap-5 border-b border-border pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">AVENOR workspace</p>
              <h1 className="mt-4 font-display text-3xl font-medium tracking-[-0.04em] sm:text-4xl">{activeTool.name}</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{activeTool.description}</p>
            </div>
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border px-3 py-1.5 text-[0.65rem] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success-foreground" /> {session ? "Live mode" : "Local mode"}
            </span>
          </div>
          <ConnectionStatus />
          <div className="py-8 lg:py-10">
            {loading ? (
              <div className="max-w-3xl rounded-xl border border-border bg-card p-5 sm:p-7 lg:p-9">
                <p className="text-sm text-muted-foreground">Checking your session…</p>
              </div>
            ) : !session ? (
              <AuthPanel />
            ) : (
              <div className="max-w-3xl rounded-xl border border-border bg-card p-5 sm:p-7 lg:p-9">
                {renderTool()}
              </div>
            )}
            {session && (
              <div className="mt-5 flex max-w-3xl flex-wrap items-center justify-between gap-3">
                <p className="text-[0.68rem] leading-5 text-muted-foreground">Signed in as {user?.email}</p>
                <button type="button" className="text-xs font-medium text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground" onClick={() => void signOut()}>Sign out</button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

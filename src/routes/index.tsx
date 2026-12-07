import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  Check,
  FileSearch,
  Mail,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { IntelligenceOrb } from "@/components/avenor/intelligence-orb";
import { SiteFooter } from "@/components/avenor/site-footer";
import { SiteHeader } from "@/components/avenor/site-header";
import type { WorkspaceTool } from "@/lib/avenor-tools";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AVENOR — AI operations intelligence" },
      { name: "description", content: "One intelligence layer to understand company data, research markets, draft communications, and govern operational risk." },
      { property: "og:title", content: "AVENOR — Your business. Understood. Optimized. In motion." },
      { property: "og:description", content: "AI operations intelligence for connected research, analysis, communication, and governed action." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

interface Capability {
  id: WorkspaceTool;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  note: string;
  icon: LucideIcon;
}

const capabilities: Capability[] = [
  {
    id: "brain",
    number: "01",
    title: "Company Brain",
    subtitle: "Your company, queryable.",
    description: "Ask precise questions about supplied company information and surface the passages that ground every answer.",
    note: "Source-linked responses",
    icon: BrainCircuit,
  },
  {
    id: "research",
    number: "02",
    title: "Research",
    subtitle: "From context to clarity.",
    description: "Analyze a research prompt against supplied context, identify recurring themes, and assemble a focused evidence brief.",
    note: "Grounded in your material",
    icon: FileSearch,
  },
  {
    id: "finance",
    number: "03",
    title: "Financial Intelligence",
    subtitle: "Find what doesn’t belong.",
    description: "Inspect transaction CSVs for potential duplicates before they distort the operational picture.",
    note: "Potential duplicates flagged",
    icon: ScanSearch,
  },
  {
    id: "email",
    number: "04",
    title: "Email Drafts",
    subtitle: "A considered first draft.",
    description: "Turn a purpose, recipient, and key points into an editable communication that stays under your control.",
    note: "Draft only. Never auto-sent.",
    icon: Mail,
  },
  {
    id: "gate",
    number: "05",
    title: "AgentGate",
    subtitle: "Action, with boundaries.",
    description: "Evaluate proposed actions against a visible demo policy before anything can affect the outside world.",
    note: "Explicit approval paths",
    icon: ShieldCheck,
  },
];

function Index() {
  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <SiteHeader />
      <main>
        <section className="relative mx-auto max-w-[90rem] px-5 pb-16 pt-32 sm:px-8 sm:pt-36 lg:px-12 lg:pb-20 lg:pt-40">
          <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-4">
            <div className="relative z-10 max-w-[46rem]">
              <div className="eyebrow reveal-up">
                <span className="size-1.5 rounded-full bg-foreground" />
                AI operations intelligence
              </div>
              <h1 className="reveal-up delay-1 mt-7 font-display text-[clamp(3.4rem,6.4vw,6.9rem)] font-medium leading-[0.91] tracking-[-0.065em]">
                <span className="block">Your business.</span>
                <span className="block">Understood. Optimized.</span>
                <span className="mt-1 block font-editorial font-normal italic tracking-[-0.035em]">In motion.</span>
              </h1>
              <p className="reveal-up delay-2 mt-8 max-w-[35rem] text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                One intelligence layer to research markets, understand company data, draft communications, and identify operational risks.
              </p>
              <div className="reveal-up delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
                <Link to="/workspace" search={{ tool: undefined }} className="button-primary">
                  Launch AVENOR <ArrowUpRight className="size-4" strokeWidth={1.7} />
                </Link>
                <a href="#capabilities" className="button-secondary">
                  Explore capabilities <ArrowDown className="size-4" strokeWidth={1.7} />
                </a>
              </div>
              <div className="reveal-up delay-4 mt-10 flex items-center gap-3 text-xs text-muted-foreground">
                <ShieldCheck className="size-4" strokeWidth={1.5} />
                <span>Human judgment stays in the loop.</span>
              </div>
            </div>
            <div className="relative -mx-3 lg:-mr-8 lg:ml-[-2rem]">
              <IntelligenceOrb />
            </div>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-y-5 border-y border-border py-5 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-muted-foreground sm:grid-cols-3 lg:grid-cols-6">
            <span className="text-foreground">One intelligence layer</span>
            <span>Research</span>
            <span>Understand</span>
            <span>Draft</span>
            <span>Detect</span>
            <span>Govern</span>
          </div>
        </section>

        <section id="platform" className="scroll-mt-20 border-b border-border">
          <div className="mx-auto grid max-w-[90rem] gap-10 px-5 py-24 sm:px-8 lg:grid-cols-[0.65fr_1.35fr] lg:px-12 lg:py-36">
            <div>
              <span className="eyebrow">The intelligence layer</span>
              <p className="mt-5 max-w-xs text-sm leading-6 text-muted-foreground">A connected operating picture, built from the information you choose to provide.</p>
            </div>
            <div>
              <h2 className="max-w-[60rem] font-display text-[clamp(2.5rem,4.7vw,5rem)] font-medium leading-[1.03] tracking-[-0.05em]">
                Not another dashboard.<br />A reasoning layer for the work <span className="font-editorial font-normal italic">already happening.</span>
              </h2>
              <div className="mt-12 grid gap-8 border-t border-border pt-8 sm:grid-cols-3">
                {[
                  ["01", "Connect context", "Bring company information, research material, and transaction data into one focused session."],
                  ["02", "Surface intelligence", "Find relevant passages, recurring themes, and anomalies without losing sight of the source."],
                  ["03", "Move with control", "Prepare communications and evaluate next actions while keeping approval where it belongs."],
                ].map(([number, title, text]) => (
                  <div key={number}>
                    <span className="font-editorial text-xl italic text-muted-foreground">{number}</span>
                    <h3 className="mt-5 text-sm font-semibold">{title}</h3>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="capabilities" className="scroll-mt-20 mx-auto max-w-[90rem] px-5 py-24 sm:px-8 lg:px-12 lg:py-36">
          <div className="grid gap-12 lg:grid-cols-[0.56fr_1.44fr] lg:gap-20">
            <div className="lg:sticky lg:top-16 lg:self-start">
              <span className="eyebrow">Five capabilities. One mind.</span>
              <h2 className="mt-6 max-w-sm font-display text-4xl font-medium leading-[1.05] tracking-[-0.045em] sm:text-5xl">
                Intelligence that earns its place in the workflow.
              </h2>
              <p className="mt-6 max-w-sm text-sm leading-6 text-muted-foreground">
                Each capability is useful on its own. Together, they turn scattered information into considered movement.
              </p>
              <Link to="/workspace" search={{ tool: undefined }} className="mt-8 inline-flex items-center gap-2 text-sm font-medium underline decoration-border underline-offset-8 transition-colors hover:decoration-foreground">
                Open the workspace <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="border-t border-border">
              {capabilities.map((capability) => {
                const Icon = capability.icon;
                return (
                  <article key={capability.id} className="group border-b border-border py-8 transition-colors sm:py-10">
                    <div className="grid gap-6 sm:grid-cols-[3rem_1fr_auto] sm:gap-7">
                      <div className="flex items-center justify-between sm:block">
                        <span className="font-editorial text-lg italic text-muted-foreground">{capability.number}</span>
                        <Icon className="size-5 text-muted-foreground transition-colors group-hover:text-foreground sm:mt-7" strokeWidth={1.35} />
                      </div>
                      <div>
                        <p className="text-[0.65rem] font-medium uppercase tracking-[0.15em] text-muted-foreground">{capability.subtitle}</p>
                        <h3 className="mt-2 font-display text-2xl font-medium tracking-[-0.035em] sm:text-3xl">{capability.title}</h3>
                        <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">{capability.description}</p>
                        <p className="mt-5 inline-flex items-center gap-2 text-xs text-muted-foreground">
                          <Check className="size-3.5" strokeWidth={1.6} /> {capability.note}
                        </p>
                      </div>
                      <Link
                        to="/workspace"
                        search={{ tool: capability.id }}
                        aria-label={`Open ${capability.title}`}
                        className="hidden size-11 items-center justify-center rounded-full border border-border text-muted-foreground transition-all group-hover:border-foreground group-hover:text-foreground sm:flex"
                      >
                        <ArrowUpRight className="size-4" strokeWidth={1.5} />
                      </Link>
                      <Link to="/workspace" search={{ tool: capability.id }} className="inline-flex items-center gap-2 text-sm font-medium sm:hidden">
                        Open capability <ArrowUpRight className="size-4" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="agentgate" className="scroll-mt-20 px-5 pb-24 sm:px-8 lg:px-12 lg:pb-36">
          <div className="mx-auto max-w-[90rem] overflow-hidden rounded-2xl border border-border bg-secondary">
            <div className="grid lg:grid-cols-2">
              <div className="p-7 sm:p-12 lg:p-16">
                <span className="eyebrow"><ShieldCheck className="size-3.5" /> AgentGate</span>
                <h2 className="mt-7 max-w-lg font-display text-4xl font-medium leading-[1.04] tracking-[-0.05em] sm:text-5xl">
                  Intelligence can propose. <span className="font-editorial font-normal italic">Policy decides.</span>
                </h2>
                <p className="mt-6 max-w-md text-sm leading-7 text-muted-foreground">
                  AgentGate places a visible checkpoint between an idea and its consequences. Low-risk analysis can proceed; external and destructive actions meet explicit boundaries.
                </p>
                <Link to="/workspace" search={{ tool: "gate" }} className="button-primary mt-8">
                  Evaluate an action <ArrowUpRight className="size-4" />
                </Link>
              </div>
              <div className="flex items-center border-t border-border p-7 sm:p-12 lg:border-l lg:border-t-0 lg:p-16">
                <div className="w-full rounded-xl border border-border bg-background p-5 shadow-float sm:p-7">
                  <div className="flex items-center justify-between border-b border-border pb-5">
                    <span className="text-xs font-medium uppercase tracking-[0.15em]">Policy evaluation</span>
                    <span className="rounded-full bg-warning px-3 py-1 text-[0.65rem] font-medium text-warning-foreground">Review required</span>
                  </div>
                  <div className="py-6">
                    <div className="flex items-start gap-4">
                      <span className="grid size-10 flex-none place-items-center rounded-lg bg-secondary"><Mail className="size-4" strokeWidth={1.5} /></span>
                      <div>
                        <p className="text-xs text-muted-foreground">Proposed action</p>
                        <p className="mt-1 text-sm font-medium">Send an external partner update</p>
                      </div>
                    </div>
                    <div className="ml-5 h-7 border-l border-border" />
                    <div className="flex items-start gap-4">
                      <span className="grid size-10 flex-none place-items-center rounded-lg bg-secondary"><ShieldCheck className="size-4" strokeWidth={1.5} /></span>
                      <div>
                        <p className="text-xs text-muted-foreground">Demo policy</p>
                        <p className="mt-1 text-sm font-medium">Human approval before external communication</p>
                      </div>
                    </div>
                  </div>
                  <p className="border-t border-border pt-5 text-xs leading-5 text-muted-foreground">Illustrative evaluation. Try the live policy tool in the workspace.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="principles" className="scroll-mt-20 border-y border-border">
          <div className="mx-auto max-w-[90rem] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <span className="eyebrow">Operating principles</span>
                <h2 className="mt-6 font-display text-4xl font-medium tracking-[-0.045em] sm:text-5xl">Clarity by design.</h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-muted-foreground">No black-box theater. Just visible inputs, inspectable outputs, and deliberate next steps.</p>
            </div>
            <div className="mt-14 grid border-t border-border md:grid-cols-3">
              {[
                ["Grounded", "Answers stay connected to the information you supply, with relevant passages kept visible."],
                ["Reviewable", "Drafts remain editable and unsent. You decide what is right before anything moves."],
                ["Governed", "Proposed actions meet a clear policy, with approval and blocking rules made explicit."],
              ].map(([title, text], index) => (
                <div key={title} className="border-b border-border py-8 md:border-b-0 md:border-r md:px-8 md:first:pl-0 md:last:border-r-0">
                  <Sparkles className="size-4 text-muted-foreground" strokeWidth={1.3} />
                  <p className="mt-8 font-editorial text-lg italic text-muted-foreground">0{index + 1}</p>
                  <h3 className="mt-3 text-xl font-medium tracking-[-0.025em]">{title}</h3>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[90rem] px-5 py-24 text-center sm:px-8 lg:px-12 lg:py-36">
          <span className="eyebrow">Begin with your business</span>
          <h2 className="mx-auto mt-7 max-w-4xl font-display text-[clamp(3rem,6vw,6rem)] font-medium leading-[0.98] tracking-[-0.06em]">
            Put your business <span className="font-editorial font-normal italic">in motion.</span>
          </h2>
          <p className="mx-auto mt-7 max-w-lg text-base leading-7 text-muted-foreground">Start with a question, a document, or a single operational signal.</p>
          <Link to="/workspace" search={{ tool: undefined }} className="button-primary mt-9">
            Launch AVENOR <ArrowUpRight className="size-4" />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

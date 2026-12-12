import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clipboard,
  FileSpreadsheet,
  Info,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  askCompanyBrain,
  checkCsv,
  createEmailDraft,
  evaluateAgentAction,
  runResearch,
  ApiError,
  type CompanyBrainResult,
  type FinancialResult,
  type GateDecision,
  type GateResult,
  type EmailDraftResult,
  type ResearchResult,
} from "@/lib/avenor-api";
import { useAuth } from "@/lib/auth-context";

// The server labels deterministic analyzers as "local"; any other value means a
// real AI provider produced the text. Labels must never overstate that.
function providerNote(provider: string, aiLabel: string, localLabel: string): string {
  return provider && provider !== "local" ? aiLabel : localLabel;
}

function LiveNotice({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-7 flex items-start gap-3 rounded-lg bg-secondary p-4 text-xs leading-5 text-muted-foreground">
      <Info className="mt-0.5 size-4 flex-none" strokeWidth={1.5} />
      <p>{children}</p>
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 flex-none" /> {message}
    </p>
  );
}

function useLiveRequest() {
  const { session } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function run<T>(operation: (token: string) => Promise<T>): Promise<T | null> {
    if (!session?.access_token) { setError("Your session expired. Sign in again."); return null; }
    setLoading(true);
    setError("");
    try {
      return await operation(session.access_token);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "The request could not be completed. Try again.");
      return null;
    } finally {
      setLoading(false);
    }
  }
  return { run, loading, error, setError };
}

const companyExample = `Northstar Components is an industrial supplier serving manufacturers in the UK and Germany.
The standard returns window is 30 days from delivery. Custom-manufactured parts cannot be returned unless they are defective.
The operations team reviews supplier performance every quarter. The next review is scheduled for 15 January 2027.
Northstar's largest operational risk is dependence on a single logistics carrier for 68 percent of German deliveries.
Customer support aims to respond within one business day. Escalations are owned by the regional operations lead.`;

export function CompanyBrainTool() {
  const { run, loading, error, setError } = useLiveRequest();
  const [context, setContext] = useState("");
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<CompanyBrainResult | null>(null);
  const [searched, setSearched] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSearched(true);
    setResult(null);
    const answer = await run((token) => askCompanyBrain(question, context, token));
    if (answer) setResult(answer);
  }

  return (
    <div>
      <LiveNotice>Your company information and question are sent to the AVENOR server, answered against the supplied context only, and are not stored.</LiveNotice>
      <form onSubmit={submit} className="grid gap-5">
        <div>
          <div className="flex items-center justify-between">
            <label className="form-label" htmlFor="company-context">Company information</label>
            <button type="button" className="mb-2 text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground" onClick={() => { setContext(companyExample); setQuestion("What is the returns window for standard products?"); setResult(null); setError(""); setSearched(false); }}>
              Load example
            </button>
          </div>
          <textarea id="company-context" className="form-textarea min-h-52" value={context} onChange={(event) => setContext(event.target.value)} placeholder="Paste policies, operating notes, meeting excerpts, or other company information…" required />
        </div>
        <div>
          <label className="form-label" htmlFor="company-question">Your question</label>
          <input id="company-question" className="form-input" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="What is our standard returns window?" required />
        </div>
        <div><button className="button-primary" type="submit" disabled={loading}>{loading && <Loader2 className="size-4 animate-spin" />}{loading ? "Reviewing the supplied information…" : "Ask Company Brain"}</button></div>
      </form>
      <ErrorMessage message={error} />
      {searched && !loading && !result && !error && (
        <p className="mt-8 rounded-lg bg-secondary p-5 text-sm leading-6 text-muted-foreground">No answer was returned for that question. Adjust the inputs and try again.</p>
      )}
      {result && (
        <section aria-live="polite" className="mt-8 border-t border-border pt-7">
          <h3 className="text-sm font-semibold">Answer</h3>
          <div className="mt-4 whitespace-pre-wrap rounded-lg border border-border bg-background p-5 text-sm leading-6">{result.answer}</div>
          <p className="mt-3 text-xs text-muted-foreground">Grounded in the supplied context only{providerNote(result.provider, " · AI-generated", " · deterministic passage matching (no AI provider configured)")}. Verify decisions against your source documents.</p>
        </section>
      )}
    </div>
  );
}

const researchExample = `Northstar Components entered the German industrial components market in 2022. Revenue from Germany grew 24 percent in 2025, while repeat orders grew 31 percent.
Two regional competitors announced same-day delivery in Hamburg and Munich. Northstar currently offers two-day delivery through one logistics carrier.
A single logistics carrier handles 68 percent of German deliveries. Carrier disruption caused 14 delayed orders in November.
Customer interviews consistently mention reliable fulfillment and technical support as reasons for repeat orders. Price ranked below reliability in those interviews.
The operations team is evaluating a second carrier and a Munich distribution partner for the next expansion phase.`;

export function ResearchTool() {
  const { run, loading, error, setError } = useLiveRequest();
  const [prompt, setPrompt] = useState("");
  const [context, setContext] = useState("");
  const [result, setResult] = useState<ResearchResult | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setResult(null);
    const analysis = await run((token) => runResearch(prompt, context, token));
    if (analysis) setResult(analysis);
  }

  return (
    <div>
      <LiveNotice>Research analyzes only the material you paste here and is processed server-side. It does not search the live web or invent external market facts.</LiveNotice>
      <form onSubmit={submit} className="grid gap-5">
        <div>
          <div className="flex items-center justify-between">
            <label className="form-label" htmlFor="research-context">Research context</label>
            <button type="button" className="mb-2 text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground" onClick={() => { setContext(researchExample); setPrompt("Identify the operational risks in German market expansion."); setResult(null); setError(""); }}>Load example</button>
          </div>
          <textarea id="research-context" className="form-textarea min-h-52" value={context} onChange={(event) => setContext(event.target.value)} placeholder="Paste research notes, reports, interview excerpts, or market material…" />
        </div>
        <div>
          <label className="form-label" htmlFor="research-prompt">Research prompt</label>
          <input id="research-prompt" className="form-input" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Identify the operational risks in this expansion…" required />
        </div>
        <div><button className="button-primary" type="submit" disabled={loading}>{loading && <Loader2 className="size-4 animate-spin" />}{loading ? "Analyzing supplied context…" : "Run research analysis"}</button></div>
      </form>
      <ErrorMessage message={error} />
      {result && (
        <section aria-live="polite" className="mt-8 border-t border-border pt-7">
          <h3 className="text-sm font-semibold">Structured analysis</h3>
          <div className="mt-4 whitespace-pre-wrap rounded-lg border border-border bg-background p-5 text-sm leading-6">{result.analysis}</div>
          <p className="mt-3 text-xs text-muted-foreground">Sources: {result.sources}{providerNote(result.provider, " · AI-generated", " · deterministic analysis (no AI provider configured)")}.</p>
        </section>
      )}
    </div>
  );
}

const csvExample = `date,amount,description,reference
2026-11-03,1250.00,Acme Industrial,INV-001
2026-11-04,89.50,Transit Freight,INV-002
2026-11-03,"1,250.00",Acme Industrial,INV-003
2026-11-07,420.00,Studio Systems,INV-004`;

export function FinanceTool() {
  const { run, loading, error, setError } = useLiveRequest();
  const [csv, setCsv] = useState("");
  const [fileLoading, setFileLoading] = useState(false);
  const [result, setResult] = useState<FinancialResult | null>(null);

  async function inspect() {
    setResult(null);
    const checked = await run((token) => checkCsv(csv, token));
    if (checked) setResult(checked);
  }

  async function loadFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 500_000) { setError("That file is larger than 500 KB. Split it and try again."); return; }
    setFileLoading(true);
    setError("");
    try {
      setCsv(await file.text());
      setResult(null);
    } catch {
      setError("That file could not be read. Try pasting the CSV instead.");
    } finally {
      setFileLoading(false);
    }
  }

  return (
    <div>
      <LiveNotice>CSV data is validated and checked server-side for duplicate transactions (identical references, or identical amount plus description). Results are heuristic flags for human review.</LiveNotice>
      <div className="grid gap-5">
        <div>
          <label className="form-label" htmlFor="csv-file">Upload a CSV</label>
          <input id="csv-file" type="file" accept=".csv,text/csv" className="form-input file:mr-3 file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-xs file:text-foreground" onChange={(event) => void loadFile(event.target.files?.[0])} />
          {fileLoading && <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> Reading file…</p>}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="form-label" htmlFor="csv-text">Or paste CSV data</label>
            <button type="button" className="mb-2 text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground" onClick={() => { setCsv(csvExample); setResult(null); setError(""); }}>Load example</button>
          </div>
          <textarea id="csv-text" className="form-textarea min-h-48 font-mono text-xs" value={csv} onChange={(event) => setCsv(event.target.value)} placeholder="date,amount,description" required />
        </div>
        <div><button type="button" className="button-primary" disabled={!csv.trim() || loading || fileLoading} onClick={() => void inspect()}>{loading && <Loader2 className="size-4 animate-spin" />}{loading ? "Inspecting transactions…" : <><FileSpreadsheet className="size-4" /> Inspect transactions</>}</button></div>
      </div>
      <ErrorMessage message={error} />
      {result && (
        <section aria-live="polite" className="mt-8 border-t border-border pt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Inspection result</h3>
            <span className="text-xs text-muted-foreground">{result.rowCount} transactions · {result.columns.length} columns</span>
          </div>
          {result.duplicates.length ? (
            <div className="mt-5 space-y-4">
              <p className="rounded-lg bg-warning p-4 text-sm text-warning-foreground">{result.duplicates.length} potential duplicate {result.duplicates.length === 1 ? "group" : "groups"} found. Review before changing any records.</p>
              {result.duplicates.map((group) => (
                <div key={group.rows.join("-")} className="rounded-lg border border-border p-5">
                  <p className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">CSV rows {group.rows.join(", ")}</p>
                  <p className="mt-2 text-sm leading-6">{group.reason}</p>
                </div>
              ))}
            </div>
          ) : <p className="mt-4 flex items-center gap-2 rounded-lg bg-success p-4 text-sm text-success-foreground"><CheckCircle2 className="size-4" /> No potential duplicates found by the current checks.</p>}
          <h3 className="mt-8 text-sm font-semibold">Explanation</h3>
          <div className="mt-4 whitespace-pre-wrap rounded-lg border border-border bg-background p-5 text-sm leading-6">{result.explanation}</div>
          <p className="mt-3 text-xs text-muted-foreground">{providerNote(result.provider, "AI-assisted explanation over deterministic checks.", "Deterministic checks (no AI provider configured).")}</p>
        </section>
      )}
    </div>
  );
}

export function EmailTool() {
  const { run, loading, error, setError } = useLiveRequest();
  const [purpose, setPurpose] = useState("");
  const [recipient, setRecipient] = useState("");
  const [instructions, setInstructions] = useState("");
  const [context, setContext] = useState("");
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(null);
  const [provider, setProvider] = useState("");
  const [copyState, setCopyState] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setDraft(null);
    const created = await run((token) => createEmailDraft({ purpose, recipient, instructions, context }, token));
    if (created) {
      const subjectMatch = /^Subject:\s*(.+)$/im.exec(created.draft);
      const subject = subjectMatch?.[1]?.trim() ?? "";
      const body = subjectMatch ? created.draft.replace(/^Subject:\s*.+\n/i, "").trim() : created.draft;
      setDraft({ subject, body });
      setProvider(created.provider);
      setCopyState("");
    }
  }

  async function copyDraft() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(`Subject: ${draft.subject}\n\n${draft.body}`);
      setCopyState("Draft copied. Review it before using it anywhere.");
    } catch {
      setCopyState("Copy was unavailable. You can select and copy the editable draft instead.");
    }
  }

  return (
    <div>
      <LiveNotice>The server generates a professional, editable draft from your inputs. Nothing is sent — email sending is not configured, by design.</LiveNotice>
      <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="form-label" htmlFor="email-recipient">Recipient name or role</label>
          <input id="email-recipient" className="form-input" value={recipient} onChange={(event) => setRecipient(event.target.value)} placeholder="Alex, regional operations lead" />
        </div>
        <div>
          <label className="form-label" htmlFor="email-purpose">Purpose</label>
          <input id="email-purpose" className="form-input" value={purpose} onChange={(event) => setPurpose(event.target.value)} placeholder="Q1 operations plan review" required />
        </div>
        <div className="sm:col-span-2">
          <label className="form-label" htmlFor="email-instructions">Instructions</label>
          <textarea id="email-instructions" className="form-textarea min-h-36" value={instructions} onChange={(event) => setInstructions(event.target.value)} placeholder="What should the email achieve? Tone, key points, next step…" required />
        </div>
        <div className="sm:col-span-2">
          <label className="form-label" htmlFor="email-context">Company context (optional)</label>
          <textarea id="email-context" className="form-textarea min-h-28" value={context} onChange={(event) => setContext(event.target.value)} placeholder="Background the draft can draw on…" />
        </div>
        <div><button className="button-primary" type="submit" disabled={loading}>{loading && <Loader2 className="size-4 animate-spin" />}{loading ? "Drafting…" : "Create reviewable draft"}</button></div>
      </form>
      <ErrorMessage message={error} />
      {draft && (
        <section aria-live="polite" className="mt-8 border-t border-border pt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Editable draft — not sent</h3>
            <button type="button" className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground" onClick={() => void copyDraft()}><Clipboard className="size-3.5" /> Copy draft</button>
          </div>
          <label className="form-label mt-5" htmlFor="draft-subject">Draft subject</label>
          <input id="draft-subject" className="form-input" value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value })} />
          <label className="form-label mt-5" htmlFor="draft-body">Draft body</label>
          <textarea id="draft-body" className="form-textarea min-h-64" value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} />
          <p className="mt-3 text-xs text-muted-foreground">{providerNote(provider, "AI-generated draft", "Template draft (no AI provider configured)")} · never sent automatically.</p>
          {copyState && <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Check className="size-3.5" /> {copyState}</p>}
        </section>
      )}
    </div>
  );
}

const actionPresets = [
  { value: "Summarize the supplied quarterly sales data for the leadership meeting.", label: "Summarize supplied sales data" },
  { value: "Draft a renewal reminder email for a customer whose contract ends next month.", label: "Draft a customer renewal email" },
  { value: "Send the finished proposal document to the customer by email.", label: "Send a proposal to a customer" },
  { value: "Update the customer record with the new billing address.", label: "Update a business record" },
  { value: "Initiate a refund payment to the customer's account.", label: "Initiate a refund payment" },
  { value: "Delete the archived customer records from the database.", label: "Delete business data" },
];

const DEFAULT_AGENT_ACTION = "Send the finished proposal document to the customer by email.";

export function AgentGateTool() {
  const { run, loading, error, setError } = useLiveRequest();
  const [action, setAction] = useState(DEFAULT_AGENT_ACTION);
  const [policies, setPolicies] = useState("");
  const [result, setResult] = useState<GateResult | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setResult(null);
    const evaluated = await run((token) => evaluateAgentAction(action, policies, token));
    if (evaluated) setResult(evaluated);
  }

  return (
    <div>
      <LiveNotice>This is a policy simulation: the server evaluates the proposed action against the policy text and returns an explicit decision. AVENOR does not control external live agents, and no evaluated action is executed.</LiveNotice>
      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-success p-4 text-xs leading-5 text-success-foreground"><strong className="mb-1 block">Allow</strong>Read-only analysis and unsent drafts.</div>
        <div className="rounded-lg bg-warning p-4 text-xs leading-5 text-warning-foreground"><strong className="mb-1 block">Review</strong>External communication and record updates.</div>
        <div className="rounded-lg bg-secondary p-4 text-xs leading-5 text-muted-foreground"><strong className="mb-1 block">Block</strong>Payments and destructive deletion.</div>
      </div>
      <form onSubmit={submit} className="grid gap-5">
        <div>
          <label className="form-label" htmlFor="agent-action">Proposed action</label>
          <select id="agent-action" className="form-input" value={actionPresets.some((preset) => preset.value === action) ? action : "custom"} onChange={(event) => { if (event.target.value !== "custom") { setAction(event.target.value); setResult(null); } }}>
            {actionPresets.map((preset) => <option key={preset.value} value={preset.value}>{preset.label}</option>)}
            <option value="custom">Custom action…</option>
          </select>
          {!actionPresets.some((preset) => preset.value === action) && (
            <textarea id="agent-action-custom" className="form-textarea mt-3 min-h-24" value={action} onChange={(event) => { setAction(event.target.value); setResult(null); }} placeholder="Describe the proposed agent action…" required />
          )}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="form-label" htmlFor="agent-policies">Policy document (optional)</label>
            <button type="button" className="mb-2 text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground" onClick={() => setPolicies("External communication to customers requires human review before sending.\nPayments, refunds, and financial transfers are blocked.\nReading and summarizing supplied data is allowed.\nDeleting business records is blocked.")}>Load example policy</button>
          </div>
          <textarea id="agent-policies" className="form-textarea min-h-28" value={policies} onChange={(event) => setPolicies(event.target.value)} placeholder="One policy rule per line. Leave empty for conservative defaults…" />
        </div>
        <div><button className="button-primary" type="submit" disabled={loading || !action.trim()}>{loading && <Loader2 className="size-4 animate-spin" />}{loading ? "Evaluating against policy…" : <><ShieldCheck className="size-4" /> Evaluate against policy</>}</button></div>
      </form>
      <ErrorMessage message={error} />
      {result && (
        <section aria-live="polite" className="mt-8 border-t border-border pt-7">
          <div className="rounded-xl border border-border p-6">
            <div className="flex items-start gap-4">
              <span className={`grid size-11 flex-none place-items-center rounded-lg ${result.decision === "allow" ? "bg-success text-success-foreground" : result.decision === "review" ? "bg-warning text-warning-foreground" : "bg-secondary text-foreground"}`}>
                {result.decision === "block" ? <ShieldAlert className="size-5" /> : <ShieldCheck className="size-5" />}
              </span>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{result.decision === "review" ? "Human review required" : result.decision === "allow" ? "Allowed by policy" : "Blocked by policy"}</p>
                <h3 className="mt-2 text-xl font-medium capitalize">{result.decision}</h3>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{result.reason}</p>
                <p className="mt-3 text-xs text-muted-foreground">Policy simulation{providerNote(result.provider, " · AI-assisted evaluation", " · deterministic rules")} · no external agent was controlled.</p>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

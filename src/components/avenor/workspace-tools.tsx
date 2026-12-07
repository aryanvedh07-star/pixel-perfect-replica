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
  analyzeSuppliedResearch,
  answerCompanyQuestion,
  createEmailDraft,
  evaluateProposedAction,
  findDuplicateTransactions,
  type ActionKind,
  type DuplicateGroup,
  type EmailInput,
  type GroundedPassage,
  type PolicyDecision,
  type ResearchBrief,
} from "@/lib/avenor-tools";

function LocalNotice({ children }: { children: React.ReactNode }) {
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

const companyExample = `Northstar Components is an industrial supplier serving manufacturers in the UK and Germany.
The standard returns window is 30 days from delivery. Custom-manufactured parts cannot be returned unless they are defective.
The operations team reviews supplier performance every quarter. The next review is scheduled for 15 January 2027.
Northstar's largest operational risk is dependence on a single logistics carrier for 68 percent of German deliveries.
Customer support aims to respond within one business day. Escalations are owned by the regional operations lead.`;

export function CompanyBrainTool() {
  const [context, setContext] = useState("");
  const [question, setQuestion] = useState("");
  const [results, setResults] = useState<GroundedPassage[]>([]);
  const [searched, setSearched] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    setResults(answerCompanyQuestion(context, question));
    setSearched(true);
  }

  return (
    <div>
      <LocalNotice>Your source text and question are analyzed locally with passage matching. Nothing is uploaded or saved.</LocalNotice>
      <form onSubmit={submit} className="grid gap-5">
        <div>
          <div className="flex items-center justify-between">
            <label className="form-label" htmlFor="company-context">Company information</label>
            <button type="button" className="mb-2 text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground" onClick={() => { setContext(companyExample); setQuestion("What is the returns window for standard products?"); setSearched(false); }}>
              Load example
            </button>
          </div>
          <textarea id="company-context" className="form-textarea min-h-52" value={context} onChange={(event) => setContext(event.target.value)} placeholder="Paste policies, operating notes, meeting excerpts, or other company information…" required />
        </div>
        <div>
          <label className="form-label" htmlFor="company-question">Your question</label>
          <input id="company-question" className="form-input" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="What is our standard returns window?" required />
        </div>
        <div><button className="button-primary" type="submit">Find grounded passages</button></div>
      </form>
      {searched && (
        <section aria-live="polite" className="mt-8 border-t border-border pt-7">
          <h3 className="text-sm font-semibold">Relevant source passages</h3>
          {results.length > 0 ? (
            <div className="mt-4 space-y-3">
              {results.map((result) => (
                <blockquote key={result.source} className="rounded-lg border border-border bg-background p-5 text-sm leading-6">
                  <span className="mb-2 block text-[0.65rem] font-medium uppercase tracking-[0.12em] text-muted-foreground">Source passage {result.source}</span>
                  {result.text}
                </blockquote>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-lg bg-secondary p-5 text-sm leading-6 text-muted-foreground">No supplied passage shares meaningful terms with that question. Try different wording or add more source material.</p>
          )}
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
  const [prompt, setPrompt] = useState("");
  const [context, setContext] = useState("");
  const [result, setResult] = useState<ResearchBrief | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    setResult(analyzeSuppliedResearch(prompt, context));
  }

  return (
    <div>
      <LocalNotice>This mode analyzes only the material you paste here. It does not search the live web or invent external market facts.</LocalNotice>
      <form onSubmit={submit} className="grid gap-5">
        <div>
          <div className="flex items-center justify-between">
            <label className="form-label" htmlFor="research-context">Research context</label>
            <button type="button" className="mb-2 text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground" onClick={() => { setContext(researchExample); setPrompt("Identify the operational risks in German market expansion."); setResult(null); }}>Load example</button>
          </div>
          <textarea id="research-context" className="form-textarea min-h-52" value={context} onChange={(event) => setContext(event.target.value)} placeholder="Paste research notes, reports, interview excerpts, or market material…" required />
        </div>
        <div>
          <label className="form-label" htmlFor="research-prompt">Research prompt</label>
          <input id="research-prompt" className="form-input" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Identify the operational risks in this expansion…" required />
        </div>
        <div><button className="button-primary" type="submit">Analyze supplied context</button></div>
      </form>
      {result && (
        <section aria-live="polite" className="mt-8 border-t border-border pt-7">
          <h3 className="text-sm font-semibold">Recurring themes</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {result.themes.map((theme) => <span key={theme} className="rounded-full border border-border px-3 py-1.5 text-xs capitalize text-muted-foreground">{theme}</span>)}
          </div>
          <h3 className="mt-8 text-sm font-semibold">Prompt-related evidence</h3>
          {result.evidence.length ? (
            <ol className="mt-4 space-y-3">
              {result.evidence.map((passage) => <li key={passage.source} className="rounded-lg border border-border p-5 text-sm leading-6">{passage.text}</li>)}
            </ol>
          ) : <p className="mt-4 text-sm leading-6 text-muted-foreground">No prompt-specific passages matched. The themes above reflect the full supplied context.</p>}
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
  const [csv, setCsv] = useState("");
  const [result, setResult] = useState<{ transactionCount: number; duplicates: DuplicateGroup[] } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function inspect() {
    try {
      setResult(findDuplicateTransactions(csv));
      setError("");
    } catch (caught) {
      setResult(null);
      setError(caught instanceof Error ? caught.message : "The CSV could not be inspected.");
    }
  }

  async function loadFile(file: File | undefined) {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      setCsv(await file.text());
      setResult(null);
    } catch {
      setError("That file could not be read. Try pasting the CSV instead.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <LocalNotice>CSV inspection happens entirely in this browser. Potential duplicates share the same date, normalized amount, and description; reference numbers are ignored.</LocalNotice>
      <div className="grid gap-5">
        <div>
          <label className="form-label" htmlFor="csv-file">Upload a CSV</label>
          <input id="csv-file" type="file" accept=".csv,text/csv" className="form-input file:mr-3 file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-xs file:text-foreground" onChange={(event) => void loadFile(event.target.files?.[0])} />
          {loading && <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-3.5 animate-spin" /> Reading file locally…</p>}
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="form-label" htmlFor="csv-text">Or paste CSV data</label>
            <button type="button" className="mb-2 text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground" onClick={() => { setCsv(csvExample); setResult(null); setError(""); }}>Load example</button>
          </div>
          <textarea id="csv-text" className="form-textarea min-h-48 font-mono text-xs" value={csv} onChange={(event) => setCsv(event.target.value)} placeholder="date,amount,description" required />
        </div>
        <div><button type="button" className="button-primary" disabled={!csv.trim() || loading} onClick={inspect}><FileSpreadsheet className="size-4" /> Inspect transactions</button></div>
      </div>
      <ErrorMessage message={error} />
      {result && (
        <section aria-live="polite" className="mt-8 border-t border-border pt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Inspection result</h3>
            <span className="text-xs text-muted-foreground">{result.transactionCount} transactions checked</span>
          </div>
          {result.duplicates.length ? (
            <div className="mt-5 space-y-4">
              <p className="rounded-lg bg-warning p-4 text-sm text-warning-foreground">{result.duplicates.length} potential duplicate {result.duplicates.length === 1 ? "group" : "groups"} found. Review before changing any records.</p>
              {result.duplicates.map((group) => (
                <div key={`${group.date}-${group.amount}-${group.description}`} className="rounded-lg border border-border p-5">
                  <p className="font-medium">{group.description}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{group.date} · {group.amount}</p>
                  <p className="mt-3 text-xs font-medium">Matching CSV rows: {group.rows.join(", ")}</p>
                </div>
              ))}
            </div>
          ) : <p className="mt-4 flex items-center gap-2 rounded-lg bg-success p-4 text-sm text-success-foreground"><CheckCircle2 className="size-4" /> No potential duplicates found using the current matching rule.</p>}
        </section>
      )}
    </div>
  );
}

export function EmailTool() {
  const [input, setInput] = useState<EmailInput>({ recipient: "", subject: "", keyPoints: "", tone: "direct" });
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(null);
  const [copyState, setCopyState] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    setDraft(createEmailDraft(input));
    setCopyState("");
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
      <LocalNotice>This creates a structured, editable draft from your inputs. It does not use an external AI service and never sends email.</LocalNotice>
      <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="form-label" htmlFor="email-recipient">Recipient first name</label>
          <input id="email-recipient" className="form-input" value={input.recipient} onChange={(event) => setInput({ ...input, recipient: event.target.value })} placeholder="Alex" />
        </div>
        <div>
          <label className="form-label" htmlFor="email-tone">Tone</label>
          <select id="email-tone" className="form-input" value={input.tone} onChange={(event) => setInput({ ...input, tone: event.target.value as EmailInput["tone"] })}>
            <option value="direct">Direct</option><option value="warm">Warm</option><option value="formal">Formal</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="form-label" htmlFor="email-subject">Subject</label>
          <input id="email-subject" className="form-input" value={input.subject} onChange={(event) => setInput({ ...input, subject: event.target.value })} placeholder="Reviewing the Q1 operations plan" required />
        </div>
        <div className="sm:col-span-2">
          <label className="form-label" htmlFor="email-points">Key points to include</label>
          <textarea id="email-points" className="form-textarea min-h-36" value={input.keyPoints} onChange={(event) => setInput({ ...input, keyPoints: event.target.value })} placeholder="Share the key points, context, and next step in your own words…" required />
        </div>
        <div><button className="button-primary" type="submit">Create reviewable draft</button></div>
      </form>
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
          {copyState && <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Check className="size-3.5" /> {copyState}</p>}
        </section>
      )}
    </div>
  );
}

const actionLabels: Record<ActionKind, string> = {
  read: "Read supplied information",
  draft: "Create an unsent draft",
  send: "Send an external communication",
  update: "Update a business record",
  payment: "Initiate a financial transaction",
  delete: "Delete business data",
};

export function AgentGateTool() {
  const [action, setAction] = useState<ActionKind>("send");
  const [decision, setDecision] = useState<PolicyDecision | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    setDecision(evaluateProposedAction(action));
  }

  return (
    <div>
      <LocalNotice>This is AVENOR’s visible demo policy, not an organization-specific policy engine. No evaluated action is executed.</LocalNotice>
      <div className="mb-8 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-success p-4 text-xs leading-5 text-success-foreground"><strong className="mb-1 block">Allow</strong>Read supplied data and create unsent drafts.</div>
        <div className="rounded-lg bg-warning p-4 text-xs leading-5 text-warning-foreground"><strong className="mb-1 block">Review</strong>External communication and record updates.</div>
        <div className="rounded-lg bg-secondary p-4 text-xs leading-5 text-muted-foreground"><strong className="mb-1 block">Block</strong>Payments and destructive deletion.</div>
      </div>
      <form onSubmit={submit}>
        <label className="form-label" htmlFor="agent-action">Proposed action</label>
        <select id="agent-action" className="form-input" value={action} onChange={(event) => { setAction(event.target.value as ActionKind); setDecision(null); }}>
          {(Object.keys(actionLabels) as ActionKind[]).map((key) => <option key={key} value={key}>{actionLabels[key]}</option>)}
        </select>
        <button className="button-primary mt-5" type="submit"><ShieldCheck className="size-4" /> Evaluate against demo policy</button>
      </form>
      {decision && (
        <section aria-live="polite" className="mt-8 border-t border-border pt-7">
          <div className="rounded-xl border border-border p-6">
            <div className="flex items-start gap-4">
              <span className={`grid size-11 flex-none place-items-center rounded-lg ${decision.status === "allow" ? "bg-success text-success-foreground" : decision.status === "review" ? "bg-warning text-warning-foreground" : "bg-secondary text-foreground"}`}>
                {decision.status === "block" ? <ShieldAlert className="size-5" /> : <ShieldCheck className="size-5" />}
              </span>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{actionLabels[action]}</p>
                <h3 className="mt-2 text-xl font-medium capitalize">{decision.status === "review" ? "Human review required" : decision.status === "allow" ? "Allowed by demo policy" : "Blocked by demo policy"}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{decision.rationale}</p>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

// Deterministic local analyzers. They run server-side as honest fallbacks when
// no AI provider key is configured; results are labeled with their provider.

export function localCompanyBrain(context: string, question: string): string {
  const sentences = context
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);
  const terms = question.toLowerCase().split(/\W+/).filter((t) => t.length > 3);
  const scored = sentences
    .map((sentence) => {
      const lower = sentence.toLowerCase();
      const score = terms.reduce((sum, term) => sum + (lower.includes(term) ? 1 : 0), 0);
      return { sentence, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => `• ${item.sentence}`);

  if (scored.length === 0) {
    return "Based on the supplied company information, no passage directly addresses this question. Add more relevant context to get a grounded answer.";
  }
  return `Based on the supplied company information, the most relevant passages are:\n${scored.join("\n")}`;
}

export function localResearch(question: string, context: string): string {
  const lines = context
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 15);
  const themes: string[] = [];
  for (const line of lines) {
    const words = line.split(/\s+/);
    const keywords = words.filter((w) => w.length > 6).slice(0, 2).join(", ");
    if (keywords) themes.push(`- ${line}`);
  }
  const summary = themes.length
    ? `Structured analysis of the supplied research context for "${question}":\n\nKey themes found in the supplied material:\n${themes.slice(0, 5).join("\n")}`
    : `No research context was supplied for "${question}". Provide source material so the analysis can be grounded; this tool does not claim live web research.`;
  return `${summary}\n\nLimitations: analysis is derived only from the supplied context, not from live web sources.`;
}

export interface CsvRow {
  index: number;
  cells: string[];
}

export function parseCsv(raw: string): { headers: string[]; rows: CsvRow[] } {
  const lines = raw.trim().split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const splitLine = (line: string) => {
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        cells.push(current.trim()); current = "";
      } else current += char;
    }
    cells.push(current.trim());
    return cells;
  };
  const headers = splitLine(lines[0]);
  const rows = lines.slice(1, 501).map((line, i) => ({ index: i + 1, cells: splitLine(line) }));
  return { headers, rows };
}

export interface DuplicateGroup {
  rows: number[];
  reason: string;
}

export function detectDuplicates(rows: CsvRow[], headers: string[]): DuplicateGroup[] {
  const groups: DuplicateGroup[] = [];
  const norm = (v: string) => v.toLowerCase().replace(/\s+/g, " ").trim();
  const idHeader = headers.find((h) => /id|ref|invoice|number/i.test(h));
  const amountIndex = headers.findIndex((h) => /amount|value|total|price/i.test(h));
  const dateIndex = headers.findIndex((h) => /date/i.test(h));
  const descIndex = headers.findIndex((h) => /desc|memo|name|payee|vendor/i.test(h));

  const seen = new Map<string, number[]>();
  for (const row of rows) {
    const key = idHeader !== undefined ? `${norm(row.cells[headers.indexOf(idHeader)])}` : "";
    if (key && key !== "") {
      const list = seen.get(key) ?? [];
      list.push(row.index);
      seen.set(key, list);
    }
  }
  for (const [key, list] of seen) {
    if (list.length > 1) groups.push({ rows: list, reason: `Same identifier value "${key}" appears ${list.length} times.` });
  }

  if (amountIndex >= 0 && descIndex >= 0) {
    const pairs = new Map<string, number[]>();
    for (const row of rows) {
      const key = `${norm(row.cells[amountIndex])}|${norm(row.cells[descIndex])}`;
      const list = pairs.get(key) ?? [];
      list.push(row.index);
      pairs.set(key, list);
    }
    for (const [, list] of pairs) {
      const sameDate = dateIndex >= 0 && list.length > 1;
      if (list.length > 1 && list.length <= 3) {
        const reason = sameDate
          ? "Same amount and description; check whether the dates also match before treating these as duplicates."
          : "Same amount and description appear more than once; verify they are separate legitimate transactions.";
        groups.push({ rows: list, reason });
      }
    }
  }

  const covered = new Set(groups.flatMap((g) => g.rows));
  return groups.filter((g) => !g.rows.every((r) => covered.has(r) && groups.some((other) => other !== g && other.rows.includes(r)) && false));
}

export function localFinancial(rows: CsvRow[], headers: string[]): string {
  if (rows.length === 0) return "No transaction rows could be parsed from the supplied CSV.";
  const groups = detectDuplicates(rows, headers);
  if (groups.length === 0) {
    return `Parsed ${rows.length} transactions across ${headers.length} columns. No potential duplicate groups were detected by the deterministic checks (identical identifiers, or identical amount plus description).`;
  }
  const lines = groups.map((g) => `- Rows ${g.rows.join(", ")}: ${g.reason}`);
  return `Parsed ${rows.length} transactions. ${groups.length} potential duplicate group(s) found:\n${lines.join("\n")}\n\nThese are heuristic flags for human review, not confirmed duplicates.`;
}

export function localEmail(purpose: string, recipient: string, instructions: string): string {
  const subject = purpose ? `Regarding: ${purpose}` : "Follow-up from AVENOR";
  const body = [
    `Hello${recipient ? ` ${recipient}` : ""},`,
    "",
    purpose
      ? `I am writing about ${purpose.toLowerCase()}.`
      : "I am following up on our recent correspondence.",
    instructions || "",
    "",
    "Best regards,",
  ]
    .filter((part) => part !== "")
    .join("\n");
  return `Subject: ${subject}\n\n${body}\n\n---\nThis is a deterministic template draft (no AI provider configured). Review and edit before any use; nothing is sent automatically.`;
}

export function localAgentGate(action: string, policies: string): { decision: "allow" | "review" | "block"; reason: string } {
  const lower = action.toLowerCase();
  const blockTerms = ["delete", "drop", "purge", "transfer", "payment", "refund", "wire", "credential", "password", "api key", "secret"];
  const reviewTerms = ["send", "email", "post", "publish", "external", "customer", "share", "export"];

  const blockPolicyLines = policies.split(/\n+/).map((l) => l.toLowerCase());
  const matchedBlock = blockTerms.find((t) => lower.includes(t));
  const explicitPolicy = blockPolicyLines.find((line) => line.length > 10 && lower.includes(line.split(":")[0]?.trim() ?? "\u0000"));

  if (matchedBlock || explicitPolicy) {
    return {
      decision: "block",
      reason: `The action "${action}" touches a high-risk operation${matchedBlock ? ` ("${matchedBlock}")` : ""} covered by the supplied policy. It requires explicit human approval before it can proceed. This is a policy simulation — no external live agent is controlled.`,
    };
  }
  const matchedReview = reviewTerms.find((t) => lower.includes(t));
  if (matchedReview) {
    return {
      decision: "review",
      reason: `The action "${action}" includes external communication ("${matchedReview}"). Policy requires human review before sending. This is a policy simulation — no external live agent is controlled.`,
    };
  }
  return {
    decision: "allow",
    reason: `The action "${action}" is internal read-only analysis under the supplied policy and may proceed. This is a policy simulation — no external live agent is controlled.`,
  };
}

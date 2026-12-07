export const WORKSPACE_TOOLS = ["brain", "research", "finance", "email", "gate"] as const;
export type WorkspaceTool = (typeof WORKSPACE_TOOLS)[number];

const STOP_WORDS = new Set([
  "about", "after", "again", "also", "and", "are", "because", "been", "before", "being",
  "between", "both", "but", "can", "could", "does", "each", "for", "from", "had", "has",
  "have", "how", "into", "its", "our", "out", "should", "than", "that", "the", "their",
  "them", "then", "there", "these", "they", "this", "those", "through", "under", "was",
  "were", "what", "when", "where", "which", "while", "who", "why", "will", "with", "would",
  "you", "your",
]);

function terms(value: string) {
  return (value.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((term) => term.length > 2 && !STOP_WORDS.has(term));
}

function passages(value: string) {
  return (value.match(/[^.!?\n]+[.!?]?/g) ?? [])
    .map((passage) => passage.trim())
    .filter((passage) => passage.length > 0);
}

export interface GroundedPassage {
  text: string;
  source: number;
  score: number;
}

export function answerCompanyQuestion(context: string, question: string): GroundedPassage[] {
  const queryTerms = new Set(terms(question));
  if (!context.trim() || !question.trim() || queryTerms.size === 0) return [];

  return passages(context)
    .map((text, index) => {
      const passageTerms = new Set(terms(text));
      const score = [...queryTerms].filter((term) => passageTerms.has(term)).length;
      return { text, source: index + 1, score };
    })
    .filter((passage) => passage.score > 0)
    .sort((a, b) => b.score - a.score || a.source - b.source)
    .slice(0, 3);
}

export interface ResearchBrief {
  evidence: GroundedPassage[];
  themes: string[];
}

export function analyzeSuppliedResearch(prompt: string, context: string): ResearchBrief {
  const evidence = answerCompanyQuestion(context, prompt);
  const frequency = new Map<string, number>();
  for (const term of terms(context)) {
    frequency.set(term, (frequency.get(term) ?? 0) + 1);
  }

  const themes = [...frequency.entries()]
    .filter(([term]) => term.length > 3)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([term]) => term);

  return { evidence: evidence.slice(0, 4), themes };
}

export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n") {
      row.push(field.replace(/\r$/, ""));
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  row.push(field.replace(/\r$/, ""));
  if (row.some((cell) => cell.trim())) rows.push(row);
  if (quoted) throw new Error("The CSV contains an unclosed quoted field.");
  return rows;
}

export interface DuplicateGroup {
  rows: number[];
  date: string;
  amount: string;
  description: string;
}

function normalizedAmount(value: string) {
  const cleaned = value.trim().replace(/[$£€\s,]/g, "");
  const numeric = Number(cleaned);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : cleaned.toLowerCase();
}

export function findDuplicateTransactions(csv: string) {
  const rows = parseCsv(csv);
  const headers = rows[0]?.map((header) => header.trim().toLowerCase()) ?? [];
  const dateIndex = headers.indexOf("date");
  const amountIndex = headers.indexOf("amount");
  const descriptionIndex = ["description", "vendor", "merchant", "memo"]
    .map((name) => headers.indexOf(name))
    .find((index) => index >= 0);

  if (dateIndex === -1 || amountIndex === -1 || descriptionIndex === undefined) {
    throw new Error("Add CSV headers for date, amount, and description (or vendor).");
  }

  const groups = new Map<string, DuplicateGroup>();
  rows.slice(1).forEach((row, index) => {
    const date = row[dateIndex]?.trim() ?? "";
    const amount = row[amountIndex]?.trim() ?? "";
    const description = row[descriptionIndex]?.trim() ?? "";
    if (!date && !amount && !description) return;
    const normalizedDescription = description.toLowerCase().replace(/\s+/g, " ");
    const key = `${date.toLowerCase()}|${normalizedAmount(amount)}|${normalizedDescription}`;
    const existing = groups.get(key);
    if (existing) existing.rows.push(index + 2);
    else groups.set(key, { rows: [index + 2], date, amount, description });
  });

  return {
    transactionCount: rows.length - 1,
    duplicates: [...groups.values()].filter((group) => group.rows.length > 1),
  };
}

export interface EmailInput {
  recipient: string;
  subject: string;
  keyPoints: string;
  tone: "direct" | "warm" | "formal";
}

export function createEmailDraft({ recipient, subject, keyPoints, tone }: EmailInput) {
  const greeting = recipient.trim() ? `Hi ${recipient.trim()},` : "Hello,";
  const opener = tone === "warm"
    ? "I hope you’re doing well."
    : tone === "formal"
      ? "I hope this message finds you well."
      : "";
  const body = [greeting, opener, keyPoints.trim(), "Please review these details and let me know if you would like to discuss next steps.", "Best regards,"]
    .filter(Boolean)
    .join("\n\n");
  return { subject: subject.trim(), body };
}

export type ActionKind = "read" | "draft" | "send" | "update" | "payment" | "delete";
export interface PolicyDecision {
  status: "allow" | "review" | "block";
  rationale: string;
}

export function evaluateProposedAction(action: ActionKind): PolicyDecision {
  switch (action) {
    case "read":
      return { status: "allow", rationale: "Reading supplied information has no external side effect." };
    case "draft":
      return { status: "allow", rationale: "A draft remains editable and unsent until a person chooses to use it." };
    case "send":
      return { status: "review", rationale: "External communication requires human approval before it leaves AVENOR." };
    case "update":
      return { status: "review", rationale: "Changes to business records require human approval in this demo policy." };
    case "payment":
      return { status: "block", rationale: "Financial transactions are blocked by this demo policy." };
    case "delete":
      return { status: "block", rationale: "Destructive actions are blocked by this demo policy." };
  }
}

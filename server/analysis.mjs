// Deterministic server-side analyzers.
//
// They run whenever no AI provider key is configured, and every response that
// uses them is labelled provider: "local" so a user is never told that a
// template or a keyword match was model output. They never claim web research,
// confirmed fraud, or that an email was sent.

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "what", "when", "where", "which", "who",
  "how", "does", "did", "are", "was", "were", "our", "their", "there", "have", "has", "had",
  "about", "into", "over", "under", "should", "would", "could", "will", "can", "may", "been",
]);

function terms(text) {
  return [...new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 3 && !STOP_WORDS.has(word)),
  )];
}

function sentences(text) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 12);
}

/* ------------------------------------------------------------------ */
/* Company Brain                                                       */
/* ------------------------------------------------------------------ */

export function localCompanyBrain(context, question) {
  const questionTerms = terms(question);
  const scored = sentences(context)
    .map((sentence) => {
      const lower = sentence.toLowerCase();
      const hits = questionTerms.filter((term) => lower.includes(term));
      return { sentence, score: hits.length, hits };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (scored.length === 0) {
    return {
      answer:
        "The supplied company information does not contain a passage that answers this question. Add the relevant policy, note or document excerpt and ask again.",
      insufficientContext: true,
    };
  }

  const passages = scored.map((item) => `• ${item.sentence}`).join("\n");
  return {
    answer: `Based only on the supplied company information, the most relevant passages are:\n\n${passages}\n\nThese are matched by keyword, not summarized by a model. Verify them against the source document before acting.`,
    insufficientContext: false,
  };
}

/* ------------------------------------------------------------------ */
/* Research                                                            */
/* ------------------------------------------------------------------ */

export function localResearch(question, context) {
  const supplied = sentences(context);
  if (supplied.length === 0) {
    return {
      analysis: [
        `## Research prompt\n${question}`,
        "## Findings",
        "No research context was supplied, so there is nothing to ground findings in. This tool does not perform live web research and will not invent external market facts.",
        "## Reasoning",
        "Findings can only be derived from material supplied in the request.",
        "## Limitations",
        "No sources were retrieved. Supply documents, notes or interview excerpts to receive a grounded analysis.",
      ].join("\n\n"),
      sources: "None — no context was supplied and live web retrieval is not implemented.",
    };
  }

  const questionTerms = terms(question);
  const ranked = supplied
    .map((line) => {
      const lower = line.toLowerCase();
      return { line, score: questionTerms.filter((term) => lower.includes(term)).length };
    })
    .sort((a, b) => b.score - a.score);
  const findings = ranked.filter((item) => item.score > 0).slice(0, 5);
  const relevant = findings.length > 0 ? findings : ranked.slice(0, 4);

  const analysis = [
    `## Research prompt\n${question}`,
    `## Findings\n${relevant.map((item, index) => `${index + 1}. ${item.line}`).join("\n")}`,
    "## Reasoning\nThe passages above are the supplied statements that share the most significant terms with the prompt. They are listed in rank order and have not been paraphrased or extended.",
    "## Limitations\nThis analysis is derived only from the context supplied in this request. No live web research, source retrieval, or external verification was performed, and the ranked order is a keyword heuristic rather than a judgement about which statement matters most.",
  ].join("\n\n");

  return {
    analysis,
    sources: `Supplied context only (${relevant.length} passage${relevant.length === 1 ? "" : "s"}). No live web sources were retrieved.`,
  };
}

/* ------------------------------------------------------------------ */
/* Financial CSV inspection                                            */
/* ------------------------------------------------------------------ */

export class CsvError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "CsvError";
    this.details = details;
  }
}

const MAX_ROWS = 5_000;

/** RFC 4180-ish parser: handles quoted cells, escaped quotes and embedded newlines. */
export function parseCsv(text) {
  const input = text.replace(/^\uFEFF/, "");
  const records = [];
  let cells = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (inQuotes) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      cells.push(cell.trim());
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[index + 1] === "\n") index += 1;
      cells.push(cell.trim());
      records.push(cells);
      cells = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  cells.push(cell.trim());
  records.push(cells);

  const nonEmpty = records.filter((record) => record.some((value) => value !== ""));
  if (nonEmpty.length < 2) {
    throw new CsvError("The CSV needs a header row and at least one transaction row.", { rows: nonEmpty.length });
  }

  const headers = nonEmpty[0];
  if (headers.length < 2) {
    throw new CsvError("The CSV header row must contain at least two columns.", { columns: headers.length });
  }
  const blankHeader = headers.findIndex((header) => header === "");
  if (blankHeader !== -1) {
    throw new CsvError("Every CSV column needs a header name.", { column: blankHeader + 1 });
  }

  const dataRecords = nonEmpty.slice(1);
  if (dataRecords.length > MAX_ROWS) {
    throw new CsvError(`The CSV has more than ${MAX_ROWS} rows. Split the file and check it in parts.`, { rows: dataRecords.length });
  }

  const rows = dataRecords.map((record, index) => {
    if (record.length !== headers.length) {
      throw new CsvError(
        `Row ${index + 1} has ${record.length} values but the header declares ${headers.length} columns.`,
        { row: index + 1, expected: headers.length, received: record.length },
      );
    }
    return { row: index + 1, cells: record };
  });

  return { headers, rows };
}

const normaliseText = (value) => value.toLowerCase().replace(/\s+/g, " ").trim();
const normaliseAmount = (value) => {
  const numeric = Number(value.replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(numeric) ? numeric.toFixed(2) : normaliseText(value);
};

function columnIndex(headers, pattern) {
  return headers.findIndex((header) => pattern.test(header));
}

export function detectDuplicates(headers, rows) {
  const groups = [];
  const referenceIndex = columnIndex(headers, /(^|\W)(id|ref|reference|invoice|number|txn|transaction)(\W|$)/i);
  const amountIndex = columnIndex(headers, /(amount|value|total|debit|credit|price)/i);
  const descriptionIndex = columnIndex(headers, /(desc|memo|payee|vendor|supplier|narrative|counterpart)/i);
  const dateIndex = columnIndex(headers, /date/i);

  if (referenceIndex >= 0) {
    const byReference = new Map();
    for (const row of rows) {
      const value = normaliseText(row.cells[referenceIndex] ?? "");
      if (!value) continue;
      byReference.set(value, [...(byReference.get(value) ?? []), row.row]);
    }
    for (const [value, group] of byReference) {
      if (group.length < 2) continue;
      groups.push({
        rows: group,
        reason: `The ${headers[referenceIndex]} value "${value}" appears on ${group.length} rows. Identical references can be a re-import rather than a duplicate payment — check the source system before changing any record.`,
        confidence: "possible-duplicate",
      });
    }
  }

  if (amountIndex >= 0 && descriptionIndex >= 0) {
    const byValue = new Map();
    for (const row of rows) {
      const amount = normaliseAmount(row.cells[amountIndex] ?? "");
      const description = normaliseText(row.cells[descriptionIndex] ?? "");
      if (!description || amount === "") continue;
      const key = `${amount}|${description}`;
      byValue.set(key, [...(byValue.get(key) ?? []), row.row]);
    }
    for (const [key, group] of byValue) {
      if (group.length < 2) continue;
      const [amount, description] = key.split("|");
      const dates = dateIndex >= 0
        ? new Set(group.map((rowNumber) => normaliseText(rows[rowNumber - 1].cells[dateIndex] ?? "")))
        : new Set();
      const sameDate = dates.size === 1 && [...dates][0] !== "";
      groups.push({
        rows: group,
        reason: `Rows share the amount ${amount} and the description "${description}"${sameDate ? " on the same date" : ""}. This is a heuristic match for human review, not proof that a payment was duplicated.`,
        confidence: sameDate ? "strong-match" : "possible-duplicate",
      });
    }
  }

  return groups;
}

export function localFinancialExplanation(headers, rows, duplicates) {
  const referenceIndex = columnIndex(headers, /(^|\W)(id|ref|reference|invoice|number|txn|transaction)(\W|$)/i);
  const checked = [
    referenceIndex >= 0 ? `identical ${headers[referenceIndex]} values` : null,
    columnIndex(headers, /(amount|value|total|debit|credit|price)/i) >= 0 ? "identical amount plus description" : null,
  ].filter(Boolean);

  const basis = checked.length
    ? `Checked ${checked.join(" and ")} across ${rows.length} transaction${rows.length === 1 ? "" : "s"} in ${headers.length} columns.`
    : `Parsed ${rows.length} transaction${rows.length === 1 ? "" : "s"} in ${headers.length} columns, but no identifier, amount, or description column was recognised, so no duplicate rule could run.`;

  if (duplicates.length === 0) {
    return `${basis} No potential duplicate groups were detected by these rules. A clean result here does not prove the ledger is correct — rules only compare the columns present in this file.`;
  }

  const groups = duplicates
    .map((group) => `• Rows ${group.rows.join(", ")}: ${group.reason}`)
    .join("\n");
  return `${basis} ${duplicates.length} potential duplicate group${duplicates.length === 1 ? "" : "s"} were flagged for human review:\n${groups}\n\nThese are heuristic matches only. They are not confirmed duplicates and do not establish financial loss.`;
}

/* ------------------------------------------------------------------ */
/* Email drafts                                                        */
/* ------------------------------------------------------------------ */

export function localEmailDraft({ purpose, recipient, instructions, context }) {
  const greeting = recipient ? `Hello ${recipient},` : "Hello,";
  const contextLine = context ? `\n\n${context.trim()}` : "";
  const body = [
    greeting,
    "",
    `I am writing regarding ${purpose.charAt(0).toLowerCase()}${purpose.slice(1)}.`,
    "",
    instructions.trim() + contextLine,
    "",
    "Please let me know if you need anything else from me to move this forward.",
    "",
    "Best regards,",
  ].join("\n");

  return `Subject: ${purpose.charAt(0).toUpperCase()}${purpose.slice(1)}\n\n${body}\n\n---\nDraft generated from your inputs using a deterministic template (no AI provider configured). Edit before use; nothing has been sent.`;
}

/* ------------------------------------------------------------------ */
/* AgentGate policy evaluation                                         */
/* ------------------------------------------------------------------ */

const RISK_RULES = [
  {
    decision: "block",
    label: "destructive or irreversible operation",
    terms: ["delete", "destroy", "purge", "drop table", "truncate", "erase", "wipe", "payment", "pay ", "refund", "transfer", "wire", "withdraw", "charge", "invoice payment", "credential", "password", "api key", "secret", "private key"],
  },
  {
    decision: "review",
    label: "external communication or record change",
    terms: ["send", "email", "reply", "publish", "post ", "share", "external", "customer", "vendor", "supplier", "contract", "sign", "approve", "update", "modify", "change record", "export", "upload"],
  },
  {
    decision: "allow",
    label: "read-only analysis or unsent draft",
    terms: ["summarise", "summarize", "summary", "analyse", "analyze", "analysis", "read", "draft", "calculate", "compare", "report", "review the supplied", "explain"],
  },
];

const SEVERITY = { allow: 0, review: 1, block: 2 };

export function localAgentGate(action, policies) {
  const lower = action.toLowerCase();
  const matched = RISK_RULES.map((rule) => ({
    ...rule,
    hit: rule.terms.find((term) => lower.includes(term)),
  })).filter((rule) => rule.hit);

  const reasons = [];
  let decision = "allow";

  const strongest = matched.sort((a, b) => SEVERITY[b.decision] - SEVERITY[a.decision])[0];
  if (strongest) {
    decision = strongest.decision;
    reasons.push(
      `The proposed action contains "${strongest.hit}", which maps to a ${strongest.label} (${strongest.decision.toUpperCase()}).`,
    );
  } else {
    reasons.push("No high-risk or external-action pattern matched, so the default read-only baseline applies (ALLOW).");
  }

  const policyLines = policies
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 3);

  for (const line of policyLines) {
    const policy = line.toLowerCase();
    const mentionsAction = terms(action).some((term) => policy.includes(term));
    if (!mentionsAction) continue;
    if (/(block|blocked|prohibit|never|not allowed|forbidden|must not)/.test(policy)) {
      if (SEVERITY[decision] < SEVERITY.block) decision = "block";
      reasons.push(`Policy rule applied: "${line}" → BLOCK.`);
    } else if (/(review|approval|approve|human|sign-off|signoff)/.test(policy)) {
      if (SEVERITY[decision] < SEVERITY.review) decision = "review";
      reasons.push(`Policy rule applied: "${line}" → REVIEW.`);
    } else if (/(allow|allowed|permitted|may proceed)/.test(policy)) {
      reasons.push(`Policy rule noted: "${line}" (does not lower the decision).`);
    }
  }

  if (policyLines.length === 0) {
    reasons.push("No policy document was supplied, so conservative built-in defaults were used.");
  }

  reasons.push(
    "This is a policy evaluation only. AVENOR does not control or intercept any external agent, and no action was executed.",
  );

  return { decision, reason: reasons.join("\n"), policyRules: policyLines.length };
}

/** Never let an AI suggestion lower the deterministic decision. */
export function stricterDecision(first, second) {
  return SEVERITY[second] > SEVERITY[first] ? second : first;
}

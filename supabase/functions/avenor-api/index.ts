import { errorResponse, jsonResponse, readJson, text } from "./_shared.ts";
import { requireAuth, unauthorized } from "./_auth.ts";
import { runAi } from "./_ai.ts";
import {
  detectDuplicates,
  localAgentGate,
  localCompanyBrain,
  localEmail,
  localFinancial,
  localResearch,
  parseCsv,
  type CsvRow,
} from "./_local-analysis.ts";

const MAX_BODY_BYTES = 512_000;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
      },
    });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/avenor-api/, "").replace(/\/+$/, "") || "/";

    if (req.method === "GET" && path === "/health") {
      return jsonResponse({ status: "ok", service: "avenor-api", time: new Date().toISOString() });
    }

    if (req.method === "GET" && path === "/api/me") {
      const auth = await requireAuth(req);
      if (!auth) return unauthorized();
      const { data: profile } = await auth.supabase
        .from("profiles")
        .select("id, email, company_name, created_at")
        .eq("id", auth.user.id)
        .maybeSingle();
      return jsonResponse({
        user: { id: auth.user.id, email: auth.user.email ?? "" },
        profile: profile ?? { id: auth.user.id, email: auth.user.email ?? "", company_name: null },
      });
    }

    const auth = await requireAuth(req);
    if (!auth) return unauthorized();

    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) {
      return errorResponse(413, "payload_too_large", "The submitted data exceeds the 500 KB limit.");
    }
    const body = await readJson(new Request(req.url, { method: "POST", body: raw, headers: { "Content-Type": "application/json" } }));

    if (req.method === "POST" && path === "/api/company-brain/ask") {
      const context = text(body["context"], 100_000);
      const question = text(body["question"], 2_000);
      if (!context || !question) return errorResponse(400, "invalid_input", "Both company context and a question are required.");
      const result = await runAi(
        "You are AVENOR Company Brain. Answer the question using ONLY the supplied company context. If the context does not contain the answer, say so plainly. Be concise and businesslike.",
        `Company context:\n"""\n${context}\n"""\n\nQuestion: ${question}`,
        () => localCompanyBrain(context, question),
      );
      return jsonResponse({ answer: result.text, provider: result.provider });
    }

    if (req.method === "POST" && path === "/api/research") {
      const question = text(body["question"], 2_000);
      const context = text(body["context"], 100_000);
      if (!question) return errorResponse(400, "invalid_input", "A research question is required.");
      const result = await runAi(
        "You are AVENOR Research. Produce a structured analysis (key themes, findings, risks, next steps) grounded ONLY in the supplied context. Never claim live web research; state that analysis derives from supplied material.",
        `Research question: ${question}\n\nSupplied context:\n"""\n${context || "(none supplied)"}\n"""`,
        () => localResearch(question, context),
      );
      return jsonResponse({ analysis: result.text, provider: result.provider, sources: "supplied context only" });
    }

    if (req.method === "POST" && path === "/api/financial/check-csv") {
      const csv = text(body["csv"], 500_000);
      if (!csv) return errorResponse(400, "invalid_input", "CSV transaction data is required.");
      const { headers, rows } = parseCsv(csv);
      if (rows.length === 0) return errorResponse(400, "invalid_input", "The CSV must include a header row and at least one transaction row.");
      const result = await runAi(
        "You are AVENOR Financial Intelligence. Given parsed CSV transactions and precomputed duplicate groups, explain the findings clearly for a business user. Never invent transactions.",
        `CSV headers: ${headers.join(", ")}\nTransactions (${rows.length} rows):\n${rows.slice(0, 100).map((r) => `${r.index}: ${r.cells.join(" | ")}`).join("\n")}\n\nDeterministic duplicate detection result (JSON): ${JSON.stringify(detectDuplicates(rows as CsvRow[], headers))}`,
        () => localFinancial(rows as CsvRow[], headers),
      );
      return jsonResponse({
        rowCount: rows.length,
        columns: headers,
        duplicates: detectDuplicates(rows as CsvRow[], headers),
        explanation: result.text,
        provider: result.provider,
      });
    }

    if (req.method === "POST" && path === "/api/email-drafts") {
      const purpose = text(body["purpose"], 1_000);
      const recipient = text(body["recipient"], 500);
      const instructions = text(body["instructions"], 5_000);
      const context = text(body["context"], 50_000);
      if (!purpose && !instructions) return errorResponse(400, "invalid_input", "Provide a purpose or instructions for the draft.");
      const result = await runAi(
        "You are AVENOR Email Drafts. Write a professional, editable draft email. Output format: a 'Subject:' line, one blank line, then the body. Do not send anything; this is a draft for human review.",
        `Purpose: ${purpose || "(unspecified)"}\nRecipient name/role: ${recipient || "(unspecified)"}\nInstructions: ${instructions || "(none)"}\nCompany context to draw on:\n"""\n${context || "(none)"}\n"""`,
        () => localEmail(purpose, recipient, instructions),
      );
      return jsonResponse({ draft: result.text, provider: result.provider, sent: false });
    }

    if (req.method === "POST" && path === "/api/agentgate/evaluate") {
      const action = text(body["action"], 2_000);
      const policies = text(body["policies"], 10_000);
      if (!action) return errorResponse(400, "invalid_input", "A proposed agent action is required.");
      const result = await runAi(
        "You are AVENOR AgentGate, a policy simulation. Evaluate the proposed agent action against the supplied policy document. Reply with exactly one line starting with DECISION: ALLOW, DECISION: REVIEW, or DECISION: BLOCK, then a short reason. Never claim to control live external agents; always note this is a simulation.",
        `Proposed action: ${action}\n\nPolicy document:\n"""\n${policies || "No policy supplied; apply conservative defaults (external communication needs review; destructive or financial operations are blocked)."}\n"""`,
        () => JSON.stringify(localAgentGate(action, policies)),
      );
      const fallback = localAgentGate(action, policies);
      let decision: "allow" | "review" | "block" = fallback.decision;
      let reason = fallback.reason;
      if (result.provider === "gateway") {
        const match = /DECISION:\s*(ALLOW|REVIEW|BLOCK)/i.exec(result.text);
        if (match) {
          decision = match[1].toLowerCase() as "allow" | "review" | "block";
          reason = result.text.replace(/DECISION:\s*(ALLOW|REVIEW|BLOCK)\s*/i, "").trim() || fallback.reason;
        }
      }
      return jsonResponse({ decision, reason, provider: result.provider, simulation: true });
    }

    return errorResponse(404, "not_found", "Unknown API route.");
  } catch (_error) {
    return errorResponse(500, "internal", "The service could not complete the request. Try again later.");
  }
});

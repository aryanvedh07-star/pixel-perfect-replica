import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { bearerToken, loadProfile, verifyAccessToken, AuthError } from "./auth.mjs";
import { AiError, generateText, providerLabel } from "./ai.mjs";
import {
  CsvError,
  detectDuplicates,
  localAgentGate,
  localCompanyBrain,
  localEmailDraft,
  localFinancialExplanation,
  localResearch,
  parseCsv,
  stricterDecision,
} from "./analysis.mjs";
import {
  agentGateSchema,
  companyBrainSchema,
  emailSchema,
  financialSchema,
  researchSchema,
  ValidationError,
} from "./validators.mjs";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

const PROTECTED = new Set([
  "/api/me",
  "/api/company-brain/ask",
  "/api/research",
  "/api/email-drafts",
  "/api/financial/check-csv",
  "/api/agentgate/evaluate",
]);

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function sendJson(response, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    ...headers,
  });
  response.end(body);
}

async function readJsonBody(request, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, "The request body is too large.");
    chunks.push(chunk);
  }
  if (size === 0) throw new HttpError(400, "A JSON request body is required.");
  const raw = Buffer.concat(chunks).toString("utf8");
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, "The request body must be valid JSON.");
  }
}

/* ------------------------------------------------------------------ */
/* Module handlers                                                     */
/* ------------------------------------------------------------------ */

async function attemptAi(config, args) {
  if (!config.ai) return { result: null, error: null };
  try {
    return { result: await generateText(config, args), error: null };
  } catch (error) {
    return { result: null, error: error instanceof AiError ? error.message : "The AI provider failed." };
  }
}

async function companyBrain(config, input) {
  const { result, error } = await attemptAi(config, {
    system:
      "You are AVENOR Company Brain. Answer strictly from the company information supplied by the user. " +
      "If the supplied information does not contain the answer, reply that the supplied information does not cover it and name what is missing. " +
      "Never invent policies, numbers, dates or names. Cite the passage you used by quoting a short fragment. Be concise and factual.",
    prompt: `Company information:\n"""\n${input.context}\n"""\n\nQuestion: ${input.question}`,
    maxTokens: 700,
  });

  if (result) {
    return {
      answer: result.text,
      provider: result.provider,
      insufficientContext: /does not cover|not (?:stated|provided|specified|mentioned)|no information|insufficient/i.test(result.text),
      aiError: null,
    };
  }

  const local = localCompanyBrain(input.context, input.question);
  return { ...local, provider: "local", aiError: error };
}

async function research(config, input) {
  const { result, error } = await attemptAi(config, {
    system:
      "You are AVENOR Research. Produce a structured report using exactly these markdown headings: Findings, Reasoning, Limitations, Sources. " +
      "Ground every statement in the context supplied by the user. You have no web access: never claim live research, never cite sources you were not given, " +
      "and state clearly in Limitations that no external retrieval was performed.",
    prompt: `Research prompt: ${input.question}\n\nSupplied context:\n"""\n${input.context || "(no context supplied)"}\n"""`,
    maxTokens: 1_100,
  });

  if (result) {
    return {
      analysis: result.text,
      provider: result.provider,
      sources: "Supplied context only — no live web retrieval was performed.",
      aiError: null,
    };
  }

  const local = localResearch(input.question, input.context);
  return { ...local, provider: "local", aiError: error };
}

async function financial(config, input) {
  const { headers, rows } = parseCsv(input.csv);
  const duplicates = detectDuplicates(headers, rows);

  let explanation = localFinancialExplanation(headers, rows, duplicates);
  let provider = "local";
  let aiError = null;

  if (duplicates.length > 0) {
    const { result, error } = await attemptAi(config, {
      system:
        "You are AVENOR Financial Intelligence. You receive deterministic duplicate-detection results for a CSV of transactions. " +
        "Explain what was flagged and what a finance reviewer should check next. Never describe a flag as confirmed fraud, a confirmed duplicate, " +
        "or financial loss; these are heuristic matches. Never invent rows or amounts that are not in the input.",
      prompt: `Columns: ${headers.join(", ")}\nTransactions: ${rows.length}\nFlags: ${JSON.stringify(duplicates)}\n\nWrite a short explanation (max 180 words).`,
      maxTokens: 400,
    });
    if (result) {
      explanation = result.text;
      provider = result.provider;
    } else {
      aiError = error;
    }
  }

  return {
    rowCount: rows.length,
    columns: headers,
    duplicates,
    explanation,
    provider,
    aiError,
    limitations:
      "Duplicate detection compares identifier, amount, description and date columns only. A clean result does not prove the ledger is correct, and a flag is not confirmed loss.",
  };
}

async function emailDraft(config, input) {
  const { result, error } = await attemptAi(config, {
    system:
      "You are AVENOR Email Drafts. Write a professional, concise email the user will review and edit. " +
      "Return exactly one 'Subject: <line>' followed by a blank line and the body. No commentary, no markdown fences. " +
      "Never claim the email was sent, never invent commitments, prices or dates that the user did not supply.",
    prompt: [
      `Purpose: ${input.purpose}`,
      `Recipient: ${input.recipient || "(unspecified)"}`,
      `Instructions: ${input.instructions}`,
      input.context ? `Company context:\n"""\n${input.context}\n"""` : "Company context: (none supplied)",
    ].join("\n\n"),
    maxTokens: 800,
  });

  let draft;
  let provider = "local";
  let aiError = null;

  if (result) {
    draft = /^\s*Subject:/i.test(result.text)
      ? result.text
      : `Subject: ${input.purpose}\n\n${result.text}`;
    provider = result.provider;
  } else {
    draft = localEmailDraft(input);
    aiError = error;
  }

  return { draft, provider, sent: false, aiError };
}

async function agentGate(config, input) {
  const local = localAgentGate(input.action, input.policies);
  let decision = local.decision;
  let reason = local.reason;
  let provider = "local";
  let aiError = null;

  if (config.ai) {
    const { result, error } = await attemptAi(config, {
      system:
        "You are AVENOR AgentGate, a policy evaluator. Classify the proposed agent action as exactly one of: allow, review, block. " +
        "allow = read-only analysis or an unsent draft. review = external communication or a record change needing a human. " +
        "block = payments, destructive deletion, credential or irreversible operations. Reply with a single line of JSON: " +
        '{"decision":"allow|review|block","reason":"one sentence"}. Nothing else.',
      prompt: `Proposed action: ${input.action}\n\nPolicy document:\n"""\n${input.policies || "(none supplied - use conservative defaults)"}\n"""`,
      maxTokens: 300,
      temperature: 0,
    });

    if (result) {
      const match = /\{[\s\S]*\}/.exec(result.text);
      let parsed = null;
      try {
        parsed = match ? JSON.parse(match[0]) : null;
      } catch {
        parsed = null;
      }
      const candidate = parsed?.decision;
      if (candidate === "allow" || candidate === "review" || candidate === "block") {
        // The AI may only raise severity; the deterministic rules can never be relaxed.
        decision = stricterDecision(local.decision, candidate);
        if (typeof parsed.reason === "string" && parsed.reason.trim()) {
          reason = `${local.reason}\nAI assessment (${result.provider}): ${parsed.reason.trim()}`;
        }
        provider = result.provider;
      } else {
        aiError = "The AI evaluator returned an unusable classification; the deterministic policy result was used.";
      }
    } else {
      aiError = error;
    }
  }

  return {
    decision,
    reason,
    provider,
    simulation: true,
    deterministic: true,
    policyRules: local.policyRules,
    aiError,
  };
}

/* ------------------------------------------------------------------ */
/* Static client                                                       */
/* ------------------------------------------------------------------ */

function createStaticHandler(staticDir) {
  const root = resolve(staticDir);
  return function serveStatic(request, response, pathname) {
    if (request.method !== "GET" && request.method !== "HEAD") return false;

    const decoded = decodeURIComponent(pathname);
    const candidate = resolve(join(root, normalize(decoded).replace(/^(\.\.[/\\])+/, "")));
    const insideRoot = candidate === root || candidate.startsWith(root + sep);
    if (!insideRoot || !existsSync(candidate) || !statSync(candidate).isFile()) return false;
    const file = candidate;

    const extension = extname(file).toLowerCase();
    const immutable = file.includes(`${sep}assets${sep}`);
    response.writeHead(200, {
      "Content-Type": MIME_TYPES[extension] ?? "application/octet-stream",
      "Content-Length": statSync(file).size,
      "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    });
    if (request.method === "HEAD") {
      response.end();
    } else {
      createReadStream(file).pipe(response);
    }
    return true;
  };
}

/* ------------------------------------------------------------------ */
/* Server-rendered pages                                               */
/* ------------------------------------------------------------------ */

// Pages are rendered by the built TanStack Start entry (dist/server/server.js) so the
// HTML the browser receives already contains the markup it hydrates. Rendering on
// demand avoids shipping a client-only shell, which React cannot hydrate.
const SSR_CANDIDATES = [join("dist", "server", "server.js"), join("dist", "server", "index.js")];

function createSsrRenderer() {
  let rendererPromise;

  async function loadRenderer() {
    for (const candidate of SSR_CANDIDATES) {
      const file = resolve(process.cwd(), candidate);
      if (!existsSync(file)) continue;
      const module = await import(pathToFileURL(file).href);
      const entry = module.default ?? module;
      if (typeof entry?.fetch === "function") return entry.fetch.bind(entry);
    }
    return null;
  }

  return async function renderPage(request, response, url) {
    if (request.method !== "GET" && request.method !== "HEAD") return false;
    rendererPromise ??= loadRenderer();
    const render = await rendererPromise;
    if (!render) return false;

    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (Array.isArray(value)) value.forEach((item) => headers.append(key, item));
      else if (typeof value === "string") headers.set(key, value);
    }

    const webRequest = new Request(url, { method: request.method, headers });
    const webResponse = await render(webRequest, process.env, {});

    response.statusCode = webResponse.status;
    webResponse.headers.forEach((value, key) => {
      if (key.toLowerCase() === "transfer-encoding") return;
      response.setHeader(key, value);
    });
    const body = Buffer.from(await webResponse.arrayBuffer());
    if (request.method === "HEAD") response.end();
    else response.end(body);
    return true;
  };
}

/* ------------------------------------------------------------------ */
/* Application                                                         */
/* ------------------------------------------------------------------ */

export function createApp(config, options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const serveStatic = options.staticDir ? createStaticHandler(options.staticDir) : null;
  const renderPage = createSsrRenderer();
  const allowedOrigins = new Set(config.corsOrigins);

  async function authenticate(request) {
    const token = bearerToken(request);
    const user = await verifyAccessToken(config, token, fetchImpl);
    const profile = await loadProfile(config, token, user, fetchImpl);
    return { user, profile };
  }

  return async function handle(request, response) {
    const url = new URL(request.url ?? "/", "http://localhost");
    const pathname = url.pathname;
    const origin = request.headers.origin;

    if (origin && allowedOrigins.has(origin)) {
      response.setHeader("Access-Control-Allow-Origin", origin);
      response.setHeader("Vary", "Origin");
      response.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
      response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    }
    response.setHeader("X-Content-Type-Options", "nosniff");

    if (request.method === "OPTIONS") {
      response.writeHead(204);
      response.end();
      return;
    }

    try {
      if (pathname === "/health") {
        if (request.method !== "GET") throw new HttpError(405, "Use GET for /health.");
        sendJson(response, 200, {
          status: "ok",
          service: "avenor-api",
          time: new Date().toISOString(),
          auth: { configured: config.authConfigured, provider: "supabase" },
          ai: { configured: Boolean(config.ai), provider: providerLabel(config) },
        });
        return;
      }

      const isApi = pathname.startsWith("/api/");
      if (!isApi) {
        if (serveStatic && serveStatic(request, response, pathname)) return;
        if (await renderPage(request, response, url)) return;
        throw new HttpError(404, "Not found.");
      }

      if (PROTECTED.has(pathname)) {
        const session = await authenticate(request);

        if (pathname === "/api/me") {
          if (request.method !== "GET") throw new HttpError(405, "Use GET for /api/me.");
          sendJson(response, 200, { user: session.user, profile: session.profile });
          return;
        }

        if (request.method !== "POST") throw new HttpError(405, "Use POST for this endpoint.");
        const body = await readJsonBody(request, config.maxBodyBytes);

        switch (pathname) {
          case "/api/company-brain/ask":
            sendJson(response, 200, await companyBrain(config, companyBrainSchema(body)));
            return;
          case "/api/research":
            sendJson(response, 200, await research(config, researchSchema(body)));
            return;
          case "/api/email-drafts":
            sendJson(response, 200, await emailDraft(config, emailSchema(body)));
            return;
          case "/api/financial/check-csv":
            sendJson(response, 200, await financial(config, financialSchema(body)));
            return;
          case "/api/agentgate/evaluate":
            sendJson(response, 200, await agentGate(config, agentGateSchema(body)));
            return;
          default:
            break;
        }
      }

      throw new HttpError(404, "Not found.");
    } catch (error) {
      if (error instanceof ValidationError) {
        sendJson(response, 400, { error: { code: "invalid_request", message: error.message, details: error.details } });
        return;
      }
      if (error instanceof CsvError) {
        sendJson(response, 422, { error: { code: "invalid_csv", message: error.message, details: error.details } });
        return;
      }
      if (error instanceof AuthError) {
        sendJson(response, error.status, { error: { code: error.code, message: error.message } });
        return;
      }
      if (error instanceof AiError) {
        sendJson(response, 502, { error: { code: "ai_provider_error", message: error.message } });
        return;
      }
      if (error instanceof HttpError) {
        sendJson(response, error.status, { error: { code: "http_error", message: error.message, details: error.details } });
        return;
      }
      console.error("[avenor-api] unhandled error", error);
      sendJson(response, 500, { error: { code: "internal_error", message: "The API could not complete the request." } });
    }
  };
}

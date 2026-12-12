import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../app.mjs";
import { readConfig } from "../config.mjs";

const VALID_TOKEN = "header.payload.signature";

/** Stubs Supabase so the API can be exercised without a live project. */
const fetchStub = async (url, init = {}) => {
  const target = String(url);
  const authorization = init.headers?.Authorization ?? "";
  if (target.endsWith("/auth/v1/user")) {
    if (authorization === `Bearer ${VALID_TOKEN}`) {
      return new Response(JSON.stringify({ id: "user-123", email: "ops@avenor.test" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ message: "invalid token" }), { status: 401 });
  }
  if (target.includes("/rest/v1/profiles")) {
    return new Response(JSON.stringify([]), { status: 200, headers: { "Content-Type": "application/json" } });
  }
  throw new Error(`unexpected fetch: ${target}`);
};

const config = {
  ...readConfig({
    SUPABASE_URL: "https://project.supabase.co",
    SUPABASE_ANON_KEY: "anon-key",
    PORT: "0",
  }),
  ai: null,
};

let baseUrl;
let close;
let staticDir;

before(async () => {
  staticDir = mkdtempSync(join(tmpdir(), "avenor-static-"));
  writeFileSync(join(staticDir, "index.html"), "<!doctype html><title>AVENOR</title><div id=root>workspace shell</div>");
  const app = createApp(config, { fetchImpl: fetchStub, staticDir });
  const { createServer } = await import("node:http");
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  close = () => new Promise((resolve) => server.close(resolve));
});

after(async () => {
  await close?.();
});

async function call(path, { method = "POST", body, token = VALID_TOKEN, headers = {} } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: response.status, json, text };
}

describe("GET /health", () => {
  test("reports service status, auth and AI provider without a token", async () => {
    const { status, json } = await call("/health", { method: "GET", token: null });
    assert.equal(status, 200);
    assert.equal(json.status, "ok");
    assert.equal(json.service, "avenor-api");
    assert.equal(json.auth.configured, true);
    assert.equal(json.ai.provider, "local");
    assert.equal(json.ai.configured, false);
  });
});

describe("authentication", () => {
  test("rejects a missing token with 401", async () => {
    const { status, json } = await call("/api/me", { method: "GET", token: null });
    assert.equal(status, 401);
    assert.equal(json.error.code, "unauthorized");
  });

  test("rejects an invalid token with 401", async () => {
    const { status } = await call("/api/company-brain/ask", {
      body: { context: "AVENOR is a business operations platform.", question: "What is it?" },
      token: "a.b.c",
    });
    assert.equal(status, 401);
  });

  test("returns the authenticated profile", async () => {
    const { status, json } = await call("/api/me", { method: "GET" });
    assert.equal(status, 200);
    assert.equal(json.user.id, "user-123");
    assert.equal(json.user.email, "ops@avenor.test");
  });

  test("reports unconfigured auth as 503 instead of accepting the request", async () => {
    const { createServer } = await import("node:http");
    const app = createApp({ ...config, authConfigured: false, supabaseUrl: "", supabaseAnonKey: "" }, { fetchImpl: fetchStub });
    const server = createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/me`, {
      headers: { Authorization: `Bearer ${VALID_TOKEN}` },
    });
    assert.equal(response.status, 503);
    await new Promise((resolve) => server.close(resolve));
  });
});

describe("POST /api/company-brain/ask", () => {
  test("answers from the supplied context and labels the provider", async () => {
    const { status, json } = await call("/api/company-brain/ask", {
      body: {
        context: "AVENOR refunds are approved by the finance lead within two business days of the request.",
        question: "Who approves refunds?",
      },
    });
    assert.equal(status, 200);
    assert.equal(json.provider, "local");
    assert.match(json.answer, /finance lead/i);
    assert.equal(json.insufficientContext, false);
  });

  test("states that the context is insufficient instead of inventing an answer", async () => {
    const { status, json } = await call("/api/company-brain/ask", {
      body: {
        context: "AVENOR refunds are approved by the finance lead within two business days of the request.",
        question: "What is the parental leave entitlement in Portugal?",
      },
    });
    assert.equal(status, 200);
    assert.equal(json.insufficientContext, true);
    assert.match(json.answer, /does not contain/i);
  });

  test("rejects a missing question with 400 and a field detail", async () => {
    const { status, json } = await call("/api/company-brain/ask", {
      body: { context: "AVENOR is a business operations platform with modules." },
    });
    assert.equal(status, 400);
    assert.equal(json.error.code, "invalid_request");
    assert.equal(json.error.details.field, "question");
  });
});

describe("POST /api/research", () => {
  test("returns a structured report that never claims live web research", async () => {
    const { status, json } = await call("/api/research", {
      body: {
        question: "How are customers describing onboarding friction?",
        context: "Customers report that importing a CSV takes three attempts. Support sees repeated schema errors. Onboarding is the top complaint in Q3.",
      },
    });
    assert.equal(status, 200);
    assert.equal(json.provider, "local");
    assert.match(json.analysis, /## Findings/);
    assert.match(json.analysis, /## Limitations/);
    assert.match(json.sources, /no live web/i);
    assert.doesNotMatch(json.analysis, /I (?:browsed|searched) the web/i);
  });

  test("works with an empty context and says so", async () => {
    const { status, json } = await call("/api/research", { body: { question: "What is our churn rate?" } });
    assert.equal(status, 200);
    assert.match(json.analysis, /No research context was supplied/);
  });
});

describe("POST /api/financial/check-csv", () => {
  const csv = [
    "date,reference,description,amount",
    "2024-01-02,INV-1001,Acme hosting,120.00",
    "2024-01-02,INV-1001,Acme hosting,120.00",
    "2024-01-05,INV-1002,Office chairs,540.00",
  ].join("\n");

  test("detects duplicate rows and refuses to call them confirmed loss", async () => {
    const { status, json } = await call("/api/financial/check-csv", { body: { csv } });
    assert.equal(status, 200);
    assert.equal(json.rowCount, 3);
    assert.ok(json.duplicates.length >= 1);
    assert.deepEqual(json.duplicates[0].rows, [1, 2]);
    assert.match(json.duplicates[0].reason, /not proof|rather than a duplicate|heuristic|not confirmed/i);
    assert.doesNotMatch(json.explanation, /confirmed (?:fraud|loss)/i);
  });

  test("reports a clean file without overstating assurance", async () => {
    const { status, json } = await call("/api/financial/check-csv", {
      body: { csv: "date,reference,description,amount\n2024-02-01,A-1,Rent,900.00\n2024-02-02,A-2,Utilities,120.00" },
    });
    assert.equal(status, 200);
    assert.equal(json.duplicates.length, 0);
    assert.match(json.explanation, /does not prove/i);
  });

  test("rejects malformed CSV with 422", async () => {
    const { status, json } = await call("/api/financial/check-csv", { body: { csv: "just,a\nheader,row,extra,value" } });
    assert.equal(status, 422);
    assert.equal(json.error.code, "invalid_csv");
  });
});

describe("POST /api/email-drafts", () => {
  test("returns an editable draft and never claims it was sent", async () => {
    const { status, json } = await call("/api/email-drafts", {
      body: {
        purpose: "Follow up on the Q3 onboarding review",
        recipient: "Priya",
        instructions: "Ask for the review notes and offer to walk through the CSV importer fixes.",
      },
    });
    assert.equal(status, 200);
    assert.match(json.draft, /^Subject: /);
    assert.match(json.draft, /Priya/);
    assert.equal(json.sent, false);
    assert.match(json.draft, /nothing has been sent/i);
  });
});

describe("POST /api/agentgate/evaluate", () => {
  test("blocks a payment action", async () => {
    const { status, json } = await call("/api/agentgate/evaluate", {
      body: { action: "Send a wire transfer of 12,000 EUR to a new supplier", policies: "Payments require human approval." },
    });
    assert.equal(status, 200);
    assert.equal(json.decision, "block");
    assert.equal(json.simulation, true);
    assert.match(json.reason, /does not control or intercept/i);
  });

  test("requires review for an external email", async () => {
    const { status, json } = await call("/api/agentgate/evaluate", {
      body: { action: "Email the customer their contract renewal terms", policies: "" },
    });
    assert.equal(status, 200);
    assert.equal(json.decision, "review");
  });

  test("allows a read-only analysis", async () => {
    const { status, json } = await call("/api/agentgate/evaluate", {
      body: { action: "Summarise the supplied invoice CSV", policies: "Read-only analysis is permitted." },
    });
    assert.equal(status, 200);
    assert.equal(json.decision, "allow");
  });

  test("honours a policy that blocks an otherwise allowed action", async () => {
    const { status, json } = await call("/api/agentgate/evaluate", {
      body: { action: "Summarise the supplied invoice CSV", policies: "Summarise is never allowed for payroll data." },
    });
    assert.equal(status, 200);
    assert.equal(json.decision, "block");
  });
});

describe("http surface", () => {
  test("unknown API routes return 404 JSON", async () => {
    const { status, json } = await call("/api/unknown", { body: {} });
    assert.equal(status, 404);
    assert.equal(json.error.code, "http_error");
  });

  test("wrong method on a module route returns 405", async () => {
    const { status } = await call("/api/research", { method: "GET" });
    assert.equal(status, 405);
  });

  test("serves server-rendered markup for deep links", async () => {
    const response = await fetch(`${baseUrl}/workspace?tool=research`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /text\/html/);
    const html = await response.text();
    // The page is rendered by the SSR entry, so the module heading is present in
    // the HTML rather than injected later by a client-only shell.
    assert.match(html, /AVENOR workspace/);
    assert.match(html, />Research</);
  });
});

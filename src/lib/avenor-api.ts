import { apiBaseUrl } from "./supabase-client";

export class ApiError extends Error {
  constructor(message: string, public readonly code: "configuration" | "unauthorized" | "network" | "timeout" | "http" | "contract", public readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

export function resolveApiBaseUrl(value: string = apiBaseUrl): string {
  if (!value?.trim()) {
    throw new ApiError(
      "The API address is not configured. Set VITE_AVENOR_API_URL to the deployed AVENOR server URL, then reload.",
      "configuration",
    );
  }
  try {
    const url = new URL(value.trim());
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) || url.username || url.password || url.search || url.hash) throw new Error();
    return url.href.replace(/\/+$/, "");
  } catch {
    throw new ApiError("The API address must use HTTPS, or HTTP on localhost, without credentials, query parameters, or a fragment.", "configuration");
  }
}

export function configuredApiBaseUrl(): string {
  return resolveApiBaseUrl(apiBaseUrl);
}

export type ApiPath =
  | "/health"
  | "/api/me"
  | "/api/company-brain/ask"
  | "/api/research"
  | "/api/email-drafts"
  | "/api/financial/check-csv"
  | "/api/agentgate/evaluate";

const AUTH_PATHS: ApiPath[] = ["/api/me", "/api/company-brain/ask", "/api/research", "/api/email-drafts", "/api/financial/check-csv", "/api/agentgate/evaluate"];

interface RequestOptions<T> {
  baseUrl?: string;
  accessToken?: string;
  timeoutMs?: number;
  body?: unknown;
  parse: (value: unknown) => T;
}

export async function requestApi<T>(path: ApiPath, options: RequestOptions<T>): Promise<T> {
  const baseUrl = resolveApiBaseUrl(options.baseUrl ?? configuredApiBaseUrl());
  const authenticated = AUTH_PATHS.includes(path);
  if (authenticated && !options.accessToken?.trim()) {
    throw new ApiError("Sign in with a valid session before using this feature.", "unauthorized", 401);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 45_000);
  const headers = new Headers({ Accept: "application/json" });
  if (authenticated && options.accessToken) headers.set("Authorization", `Bearer ${options.accessToken}`);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: options.body !== undefined ? "POST" : "GET",
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      signal: controller.signal,
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
    });
    if (response.status === 401) throw new ApiError("Your session was rejected or has expired. Sign in again.", "unauthorized", 401);
    if (!response.ok) {
      // The API reports a specific reason; prefer it over a generic status text.
      const reported = await readReportedError(response);
      if (reported) throw new ApiError(reported, "http", response.status);
      const message = response.status === 400 ? "The request was rejected. Check the submitted inputs."
        : response.status === 403 ? "Your account does not have permission for this request."
        : response.status === 413 ? "The submitted data is too large."
        : response.status === 429 ? "The service is busy or its quota has been reached. Try again later."
        : response.status >= 500 ? "The API service could not complete the request. Try again later."
        : `The API rejected the request (HTTP ${response.status}).`;
      throw new ApiError(message, "http", response.status);
    }
    if (!/\bapplication\/(?:[\w.-]+\+)?json\b/i.test(response.headers.get("content-type") ?? "")) {
      throw new ApiError("The API returned a web page instead of JSON.", "contract", response.status);
    }
    let value: unknown;
    try { value = await response.json(); }
    catch { throw new ApiError("The API returned unreadable JSON.", "contract", response.status); }
    try { return options.parse(value); }
    catch { throw new ApiError("The API response does not match the expected format.", "contract", response.status); }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) throw new ApiError("The API did not respond within the time limit. Try again.", "timeout");
    throw new ApiError("The API could not be reached. Check your connection and try again.", "network");
  } finally {
    clearTimeout(timer);
  }
}

async function readReportedError(response: Response): Promise<string> {
  try {
    if (!/\bapplication\/(?:[\w.-]+\+)?json\b/i.test(response.headers.get("content-type") ?? "")) return "";
    const value = (await response.json()) as Record<string, unknown>;
    const error = value["error"] as Record<string, unknown> | undefined;
    const message = typeof error?.["message"] === "string" ? error["message"] : "";
    return message.trim().slice(0, 300);
  } catch {
    return "";
  }
}

function expectString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value) throw new Error(`missing ${field}`);
  return value;
}

function expectStringOrEmpty(value: unknown, field: string): string {
  if (typeof value !== "string") throw new Error(`missing ${field}`);
  return value;
}

export interface HealthResult {
  status: string;
  service: string;
}

export async function inspectApiHealth(): Promise<HealthResult> {
  return requestApi("/health", {
    parse: (value) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
      const record = value as Record<string, unknown>;
      return { status: expectString(record["status"], "status"), service: expectString(record["service"], "service") };
    },
  });
}

export interface MeResult {
  user: { id: string; email: string };
  profile: { id: string; email: string; company_name: string | null };
}

export async function fetchMe(accessToken: string): Promise<MeResult> {
  return requestApi("/api/me", {
    accessToken,
    parse: (value) => {
      if (!value || typeof value !== "object") throw new Error();
      const record = value as Record<string, unknown>;
      const user = record["user"] as Record<string, unknown> | undefined;
      const profile = record["profile"] as Record<string, unknown> | undefined;
      if (!user || !profile) throw new Error();
      return {
        user: { id: expectString(user["id"], "user.id"), email: expectStringOrEmpty(user["email"], "user.email") },
        profile: { id: expectString(profile["id"], "profile.id"), email: expectStringOrEmpty(profile["email"], "profile.email"), company_name: typeof profile["company_name"] === "string" ? profile["company_name"] : null },
      };
    },
  });
}

export interface CompanyBrainResult {
  answer: string;
  provider: string;
}

export async function askCompanyBrain(question: string, context: string, accessToken: string): Promise<CompanyBrainResult> {
  return requestApi("/api/company-brain/ask", {
    accessToken,
    body: { question, context },
    parse: (value) => {
      if (!value || typeof value !== "object") throw new Error();
      const record = value as Record<string, unknown>;
      return { answer: expectString(record["answer"], "answer"), provider: expectStringOrEmpty(record["provider"], "provider") };
    },
  });
}

export interface ResearchResult {
  analysis: string;
  provider: string;
  sources: string;
}

export async function runResearch(question: string, context: string, accessToken: string): Promise<ResearchResult> {
  return requestApi("/api/research", {
    accessToken,
    body: { question, context },
    parse: (value) => {
      if (!value || typeof value !== "object") throw new Error();
      const record = value as Record<string, unknown>;
      return {
        analysis: expectString(record["analysis"], "analysis"),
        provider: expectStringOrEmpty(record["provider"], "provider"),
        sources: expectStringOrEmpty(record["sources"], "sources"),
      };
    },
  });
}

export interface FinancialResult {
  rowCount: number;
  columns: string[];
  duplicates: Array<{ rows: number[]; reason: string }>;
  explanation: string;
  provider: string;
}

export async function checkCsv(csv: string, accessToken: string): Promise<FinancialResult> {
  return requestApi("/api/financial/check-csv", {
    accessToken,
    body: { csv },
    parse: (value) => {
      if (!value || typeof value !== "object") throw new Error();
      const record = value as Record<string, unknown>;
      if (!Array.isArray(record["duplicates"]) || !Array.isArray(record["columns"])) throw new Error();
      if (typeof record["rowCount"] !== "number") throw new Error();
      return {
        rowCount: record["rowCount"],
        columns: record["columns"].map((column) => expectStringOrEmpty(column, "column")),
        duplicates: (record["duplicates"] as Array<Record<string, unknown>>).map((group) => ({
          rows: Array.isArray(group["rows"]) ? group["rows"].map((row) => Number(row)) : [],
          reason: expectStringOrEmpty(group["reason"], "reason"),
        })),
        explanation: expectString(record["explanation"], "explanation"),
        provider: expectStringOrEmpty(record["provider"], "provider"),
      };
    },
  });
}

export interface EmailDraftResult {
  draft: string;
  provider: string;
  sent: boolean;
}

export async function createEmailDraft(input: { purpose: string; recipient: string; instructions: string; context: string }, accessToken: string): Promise<EmailDraftResult> {
  return requestApi("/api/email-drafts", {
    accessToken,
    body: input,
    parse: (value) => {
      if (!value || typeof value !== "object") throw new Error();
      const record = value as Record<string, unknown>;
      return {
        draft: expectString(record["draft"], "draft"),
        provider: expectStringOrEmpty(record["provider"], "provider"),
        sent: record["sent"] === true,
      };
    },
  });
}

export type GateDecision = "allow" | "review" | "block";

export interface GateResult {
  decision: GateDecision;
  reason: string;
  provider: string;
  simulation: boolean;
}

export async function evaluateAgentAction(action: string, policies: string, accessToken: string): Promise<GateResult> {
  return requestApi("/api/agentgate/evaluate", {
    accessToken,
    body: { action, policies },
    parse: (value) => {
      if (!value || typeof value !== "object") throw new Error();
      const record = value as Record<string, unknown>;
      const decision = record["decision"];
      if (decision !== "allow" && decision !== "review" && decision !== "block") throw new Error();
      return {
        decision,
        reason: expectStringOrEmpty(record["reason"], "reason"),
        provider: expectStringOrEmpty(record["provider"], "provider"),
        simulation: record["simulation"] === true,
      };
    },
  });
}

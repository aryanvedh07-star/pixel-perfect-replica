export const DEFAULT_API_BASE_URL = "https://opspilot-ai-v2-test.onrender.com";

export class ApiError extends Error {
  constructor(message: string, public readonly code: "configuration" | "unauthorized" | "network" | "timeout" | "http" | "contract", public readonly status?: number) {
    super(message);
    this.name = "ApiError";
  }
}

export function resolveApiBaseUrl(value: string = DEFAULT_API_BASE_URL): string {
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
  return resolveApiBaseUrl(import.meta.env['VITE_API_BASE_URL'] || DEFAULT_API_BASE_URL);
}

interface RequestOptions<T> {
  baseUrl?: string;
  accessToken?: string;
  timeoutMs?: number;
  parse: (value: unknown) => T;
}

// Only GET diagnostics are callable until real POST contracts are available.
export async function requestApi<T>(path: "/health" | "/api/me", options: RequestOptions<T>): Promise<T> {
  const baseUrl = resolveApiBaseUrl(options.baseUrl ?? configuredApiBaseUrl());
  if (path === "/api/me" && !options.accessToken?.trim()) {
    throw new ApiError("Sign in with a valid session before checking your account.", "unauthorized", 401);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 30_000);
  const headers = new Headers({ Accept: "application/json" });
  if (path === "/api/me" && options.accessToken) headers.set("Authorization", `Bearer ${options.accessToken}`);
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method: "GET", headers, signal: controller.signal, credentials: "omit", redirect: "error", cache: "no-store",
    });
    if (response.status === 401) throw new ApiError("Your session was rejected or has expired. Sign in again.", "unauthorized", 401);
    if (!response.ok) {
      const message = response.status === 403 ? "Your account does not have permission for this request."
        : response.status === 429 ? "The service is busy or its quota has been reached. Try again later."
        : response.status >= 500 ? "The API service could not complete the request. Try again later."
        : `The API rejected the request (HTTP ${response.status}).`;
      throw new ApiError(message, "http", response.status);
    }
    if (!/\bapplication\/(?:[\w.-]+\+)?json\b/i.test(response.headers.get("content-type") ?? "")) {
      throw new ApiError("The API returned a web page instead of JSON. The FastAPI service must be deployed at this address.", "contract", response.status);
    }
    let value: unknown;
    try { value = await response.json(); }
    catch { throw new ApiError("The API returned unreadable JSON.", "contract", response.status); }
    try { return options.parse(value); }
    catch { throw new ApiError("The API response does not match the expected format.", "contract", response.status); }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) throw new ApiError("The API did not respond within the time limit. Try again.", "timeout");
    throw new ApiError("The API could not be reached. Check your connection and the service’s allowed frontend origins (CORS).", "network");
  } finally {
    clearTimeout(timer);
  }
}

export async function inspectApiHealth(): Promise<void> {
  // No health-status field is assumed; JSON transport does not prove module readiness.
  await requestApi("/health", { parse: (value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value;
  } });
}
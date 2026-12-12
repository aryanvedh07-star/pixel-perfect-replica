import { afterEach, describe, expect, it, vi } from "vitest";
import { requestApi, resolveApiBaseUrl } from "@/lib/avenor-api";
import { apiBaseUrl } from "@/lib/supabase-client";

const parse = (value: unknown) => value;
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("AVENOR API configuration", () => {
  it("defaults to the AVENOR server API address", () => {
    expect(resolveApiBaseUrl()).toBe(resolveApiBaseUrl(apiBaseUrl));
  });
  it("supports the requested local development address", () => {
    expect(resolveApiBaseUrl("http://127.0.0.1:8000/")).toBe("http://127.0.0.1:8000");
  });
  it("rejects embedded credentials and insecure remote addresses", () => {
    expect(() => resolveApiBaseUrl("https://user:secret@example.com")).toThrow();
    expect(() => resolveApiBaseUrl("http://example.com")).toThrow();
  });
});

describe("AVENOR API transport (isolated tests, not live integration)", () => {
  it("does not make a protected request without an access token", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    await expect(requestApi("/api/me", { parse })).rejects.toMatchObject({ code: "unauthorized", status: 401 });
    expect(fetch).not.toHaveBeenCalled();
  });
  it("attaches a bearer token to the protected endpoint", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{"id":"test-only"}', { headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetch);
    await requestApi("/api/me", { parse, accessToken: "test-only-token" });
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/api/me"), expect.objectContaining({ credentials: "omit" }));
    const init = fetch.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer test-only-token");
  });
  it("never attaches a token to public health checks", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}', { headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetch);
    await requestApi("/health", { parse, accessToken: "test-only-token" });
    const init = fetch.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(new Headers(init?.headers).has("Authorization")).toBe(false);
  });
  it("rejects HTML with HTTP 200 rather than reporting API success", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('<html>Streamlit</html>', { headers: { "content-type": "text/html" } })));
    await expect(requestApi("/health", { parse })).rejects.toMatchObject({ code: "contract", status: 200 });
  });
  it("rejects malformed JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{', { headers: { "content-type": "application/json" } })));
    await expect(requestApi("/health", { parse })).rejects.toMatchObject({ code: "contract" });
  });
  it("requires the caller's response validation to pass", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{}', { headers: { "content-type": "application/json" } })));
    await expect(requestApi("/health", { parse: () => { throw new Error("Missing field"); } })).rejects.toMatchObject({ code: "contract" });
  });
  it("handles an expired or rejected token", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    await expect(requestApi("/api/me", { parse, accessToken: "invalid-test-token" })).rejects.toMatchObject({ code: "unauthorized", status: 401 });
  });
  it.each([400, 403, 429, 500])("handles HTTP %i without exposing response contents", async (status) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("sensitive-test-detail", { status })));
    await expect(requestApi("/health", { parse })).rejects.toMatchObject({ code: "http", status });
    await expect(requestApi("/health", { parse })).rejects.not.toThrow("sensitive-test-detail");
  });
  it("handles network and CORS failures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(requestApi("/health", { parse })).rejects.toMatchObject({ code: "network" });
  });
  it("aborts a stalled request", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    })));
    const assertion = expect(requestApi("/health", { parse, timeoutMs: 100 })).rejects.toMatchObject({ code: "timeout" });
    await vi.advanceTimersByTimeAsync(100);
    await assertion;
  });
});
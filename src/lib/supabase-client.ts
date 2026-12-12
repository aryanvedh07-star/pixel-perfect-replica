import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Only browser-safe, public values belong here. The service-role key and every
// AI provider credential stay on the AVENOR API server (see server/config.mjs).
const supabaseUrl = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)?.trim() ?? "";
const supabaseAnonKey = (import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined)?.trim() ?? "";

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const authConfigError = supabaseConfigured
  ? ""
  : "Authentication is not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the deployment environment, then reload.";

// A missing configuration must never crash the marketing page: the client is
// null and the auth layer reports a readable configuration error instead.
export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;

/**
 * Base address of the AVENOR API.
 *
 * `VITE_AVENOR_API_URL` is used when the API is hosted separately. Otherwise the
 * origin serving this page is used, because the Node server serves the built
 * client and the API from one process. A localhost address is never used as a
 * production default; local development sets VITE_AVENOR_API_URL explicitly.
 */
export function apiBaseUrlFromEnv(): string {
  const configured = (import.meta.env["VITE_AVENOR_API_URL"] as string | undefined)?.trim();
  if (configured) return configured;
  if (typeof window !== "undefined" && window.location?.origin) return window.location.origin;
  return "";
}

export const apiBaseUrl = apiBaseUrlFromEnv();

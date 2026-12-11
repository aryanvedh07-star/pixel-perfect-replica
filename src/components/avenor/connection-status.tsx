import { useState } from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError, configuredApiBaseUrl, inspectApiHealth } from "@/lib/avenor-api";

export function ConnectionStatus() {
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState("");
  let address: string;
  try { address = configuredApiBaseUrl(); }
  catch (error) { address = error instanceof ApiError ? error.message : "Invalid API configuration"; }

  async function check() {
    setChecking(true);
    setResult("");
    try {
      await inspectApiHealth();
      setResult("The health endpoint returned JSON. Authentication and all five live modules still require verification.");
    } catch (error) {
      setResult(error instanceof ApiError ? error.message : "The connection check could not be completed.");
    } finally { setChecking(false); }
  }

  return (
    <section aria-label="Live service connection" className="max-w-3xl border-b border-border py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-medium"><AlertCircle className="size-4 text-muted-foreground" /> Live services unavailable</h2>
        <Button variant="outline" size="sm" disabled={checking} onClick={() => void check()}>
          {checking ? <Loader2 className="animate-spin" /> : <RefreshCw />}
          {checking ? "Checking…" : "Check connection"}
        </Button>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">Sign-in is not configured, and the API’s request formats are unavailable. The tools below remain local utilities, not authenticated AI services.</p>
      <details className="mt-3 text-xs text-muted-foreground">
        <summary className="w-fit cursor-pointer py-1 font-medium text-foreground">Connection details</summary>
        <dl className="mt-3 grid gap-2 leading-5">
          <div><dt className="font-medium text-foreground">API address</dt><dd className="break-all">{address}</dd></div>
          <div><dt className="font-medium text-foreground">Authentication configuration missing</dt><dd>Connect the existing authentication project in Lovable Settings → General → External Supabase. Required public configuration: <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.</dd></div>
          <div><dt className="font-medium text-foreground">API deployment required</dt><dd>The supplied address returned Streamlit HTML at /health, /docs, /openapi.json, and /api/me during verification. A JSON health response alone does not verify the live modules.</dd></div>
        </dl>
      </details>
      <p role="status" aria-live="polite" className="mt-3 text-xs leading-5 text-muted-foreground">{result || (checking ? "Checking the health endpoint; no company data is submitted." : "No company inputs are sent by this connection check.")}</p>
    </section>
  );
}
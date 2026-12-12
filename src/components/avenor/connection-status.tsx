import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw, ServerCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError, configuredApiBaseUrl, inspectApiHealth } from "@/lib/avenor-api";

export function ConnectionStatus() {
  const [checking, setChecking] = useState(false);
  const [healthy, setHealthy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState("");
  // The API address depends on the browser origin, so it is resolved after mount to
  // keep the server-rendered markup identical to the hydrated client tree.
  const [address, setAddress] = useState("");

  useEffect(() => {
    try { setAddress(configuredApiBaseUrl()); }
    catch (error) { setAddress(error instanceof ApiError ? error.message : "Invalid API configuration"); }
  }, []);

  useEffect(() => {
    let cancelled = false;
    // A single miss right after a deploy is usually a cold start, so retry once
    // before telling the user the API is unreachable.
    (async () => {
      let ok = false;
      for (let attempt = 0; attempt < 2 && !ok; attempt += 1) {
        if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 900));
        try { await inspectApiHealth(); ok = true; } catch { ok = false; }
        if (cancelled) return;
      }
      if (cancelled) return;
      setHealthy(ok);
      setChecked(true);
    })();
    return () => { cancelled = true; };
  }, []);

  async function check() {
    setChecking(true);
    setResult("");
    try {
      await inspectApiHealth();
      setHealthy(true);
      setChecked(true);
      setResult("Connected. Sign in to use the live modules.");
    } catch (error) {
      setHealthy(false);
      setChecked(true);
      setResult(error instanceof ApiError ? error.message : "The connection check could not be completed.");
    } finally { setChecking(false); }
  }

  return (
    <section aria-label="Live service connection" className="max-w-3xl border-b border-border py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          {healthy ? <CheckCircle2 className="size-4 text-success-foreground" /> : <ServerCog className="size-4 text-muted-foreground" />}
          {healthy ? "Live services connected" : checked ? "Live services unavailable" : "Checking live services…"}
        </h2>
        <Button variant="outline" size="sm" disabled={checking} onClick={() => void check()}>
          {checking ? <Loader2 className="animate-spin" /> : <RefreshCw />}
          {checking ? "Checking…" : "Check connection"}
        </Button>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        {!checked
          ? "Verifying the AVENOR API health endpoint. No company data is submitted."
          : healthy
            ? "The workspace runs its five modules against the AVENOR server API. Sign in below to use them; your inputs are processed server-side and are not stored."
            : "The live API could not be reached just now. Retry the connection check; the modules below require it."}
      </p>
      <details className="mt-3 text-xs text-muted-foreground">
        <summary className="w-fit cursor-pointer py-1 font-medium text-foreground">Connection details</summary>
        <dl className="mt-3 grid gap-2 leading-5">
          <div><dt className="font-medium text-foreground">API address</dt><dd className="break-all">{address || "Resolving…"}</dd></div>
          <div><dt className="font-medium text-foreground">Authentication</dt><dd>Email and password accounts. Sessions persist in this browser; sign out any time.</dd></div>
        </dl>
      </details>
      <p role="status" aria-live="polite" className="mt-3 text-xs leading-5 text-muted-foreground">{result || (checking ? "Checking the health endpoint; no company data is submitted." : "")}</p>
    </section>
  );
}

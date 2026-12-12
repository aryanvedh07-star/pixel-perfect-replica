import { useState, type FormEvent } from "react";
import { Loader2, LockKeyhole } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

export function AuthPanel() {
  const { signIn, signUp, error, loading, clearError } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    clearError();
    if (mode === "signup") void signUp(email, password, companyName);
    else void signIn(email, password);
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-secondary text-foreground"><LockKeyhole className="size-4" strokeWidth={1.5} /></span>
          <div>
            <h2 className="text-lg font-medium">{mode === "signin" ? "Sign in to AVENOR" : "Create your AVENOR account"}</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">The workspace's live modules run server-side and require an account.</p>
          </div>
        </div>
        <form onSubmit={submit} className="mt-7 grid gap-5">
          {mode === "signup" && (
            <div>
              <label className="form-label" htmlFor="auth-company">Company name (optional)</label>
              <input id="auth-company" className="form-input" value={companyName} onChange={(event) => setCompanyName(event.target.value)} placeholder="Northstar Components" autoComplete="organization" />
            </div>
          )}
          <div>
            <label className="form-label" htmlFor="auth-email">Email</label>
            <input id="auth-email" type="email" className="form-input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" autoComplete="email" required />
          </div>
          <div>
            <label className="form-label" htmlFor="auth-password">Password</label>
            <input id="auth-password" type="password" className="form-input" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "signup" ? "At least 8 characters" : "Your password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required />
          </div>
          {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-xs leading-5 text-destructive">{error}</p>}
          <button className="button-primary" type="submit" disabled={loading}>
            {loading && <Loader2 className="size-4 animate-spin" />}
            {mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          {mode === "signin" ? "New to AVENOR? " : "Already have an account? "}
          <button type="button" className="font-medium text-foreground underline decoration-border underline-offset-4 hover:text-foreground" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); clearError(); }}>
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}

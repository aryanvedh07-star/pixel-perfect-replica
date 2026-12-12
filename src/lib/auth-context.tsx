import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { authConfigError, supabase, supabaseConfigured } from "./supabase-client";

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  error: string;
  signUp: (email: string, password: string, companyName: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

const GENERIC_ERROR = "Sign-in could not be completed. Check your details and try again.";

function mapAuthError(code: string | undefined): string {
  if (code === "invalid_credentials" || code === 400 + "") return "That email and password combination was not accepted.";
  if (code === "user_already_exists" || code === "email_exists") return "An account with that email already exists. Sign in instead.";
  if (code === "weak_password") return "Choose a stronger password (at least 8 characters).";
  if (code === "email_not_confirmed") return "That email still needs confirmation before sign-in.";
  if (code === "over_request_rate_limit" || code === "over_email_send_rate_limit") return "Too many attempts. Wait a moment and try again.";
  return GENERIC_ERROR;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [error, setError] = useState(authConfigError);

  useEffect(() => {
    // Without Supabase configuration the app still renders; sign-in reports the
    // missing configuration instead of crashing the page.
    if (!supabase) { setLoading(false); return; }

    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(() => ({
    session,
    user: session?.user ?? null,
    loading,
    error,
    clearError: () => setError(""),
    async signUp(email, password, companyName) {
      if (!supabase) { setError(authConfigError); return false; }
      setError("");
      setLoading(true);
      try {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password });
        if (signUpError) { setError(mapAuthError(signUpError.code)); return false; }
        if (data.session) {
          if (companyName.trim()) {
            await supabase.from("profiles").upsert({ id: data.user?.id, email, company_name: companyName.trim() });
          }
          setSession(data.session);
        } else {
          setError("Account created. Check your email to confirm, then sign in.");
        }
        return Boolean(data.session);
      } catch {
        setError(GENERIC_ERROR);
        return false;
      } finally {
        setLoading(false);
      }
    },
    async signIn(email, password) {
      if (!supabase) { setError(authConfigError); return false; }
      setError("");
      setLoading(true);
      try {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) { setError(mapAuthError(signInError.code)); return false; }
        setSession(data.session);
        return true;
      } catch {
        setError(GENERIC_ERROR);
        return false;
      } finally {
        setLoading(false);
      }
    },
    async signOut() {
      await supabase?.auth.signOut();
      setSession(null);
    },
  }), [session, loading, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

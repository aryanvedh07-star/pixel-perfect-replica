// Supabase access-token verification.
//
// The browser holds a Supabase session; the API never trusts a token blindly.
// Each request with a bearer token is validated against the Supabase auth
// endpoint using the project's public anon key, so a forged or expired token is
// rejected here rather than reaching any analyzer.

export class AuthError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.code = code;
  }
}

export async function verifyAccessToken(config, token, fetchImpl = fetch) {
  if (!config.authConfigured) {
    throw new AuthError(
      "Authentication is not configured on the server. Set SUPABASE_URL and SUPABASE_ANON_KEY.",
      503,
      "auth_unconfigured",
    );
  }
  if (!token || token.split(".").length !== 3) {
    throw new AuthError("A valid Supabase access token is required.", 401, "unauthorized");
  }

  let response;
  try {
    response = await fetchImpl(`${config.supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new AuthError("The authentication service could not be reached.", 503, "auth_unavailable");
  }

  if (response.status === 401 || response.status === 403) {
    throw new AuthError("Your session was rejected or has expired. Sign in again.", 401, "unauthorized");
  }
  if (!response.ok) {
    throw new AuthError("The authentication service rejected the request.", 503, "auth_unavailable");
  }

  const user = await response.json();
  if (!user || typeof user.id !== "string") {
    throw new AuthError("The authentication service returned an unusable session.", 401, "unauthorized");
  }
  return { id: user.id, email: typeof user.email === "string" ? user.email : "" };
}

/**
 * Reads the caller's profile row through PostgREST with the caller's own token so
 * row level security applies. If the profiles table is missing, the profile is
 * derived from the authenticated user instead of failing the request.
 */
export async function loadProfile(config, token, user, fetchImpl = fetch) {
  try {
    const response = await fetchImpl(
      `${config.supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,email,company_name`,
      {
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      },
    );
    if (response.ok) {
      const rows = await response.json();
      const profile = Array.isArray(rows) ? rows[0] : null;
      if (profile && typeof profile.id === "string") {
        return {
          id: profile.id,
          email: typeof profile.email === "string" ? profile.email : user.email,
          company_name: typeof profile.company_name === "string" ? profile.company_name : null,
          source: "profiles",
        };
      }
    }
  } catch {
    // fall through to the derived profile
  }
  return { id: user.id, email: user.email, company_name: null, source: "auth" };
}

export function bearerToken(request) {
  const header = request.headers.authorization ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : "";
}

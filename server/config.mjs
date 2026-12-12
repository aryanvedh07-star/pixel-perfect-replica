// Runtime configuration for the AVENOR API server.
// Every value is read from the environment; no secret is ever baked into the client.

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function readConfig(env = process.env) {
  // The Supabase project URL/anon key are public values. The same project is used
  // by the browser client (VITE_*) and by the server (SUPABASE_*), so either name
  // is accepted to avoid double configuration.
  const supabaseUrl = clean(env.SUPABASE_URL || env.VITE_SUPABASE_URL).replace(/\/+$/, "");
  const supabaseAnonKey = clean(env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY);

  const openAiKey = clean(env.OPENAI_API_KEY);
  const gatewayKey = clean(env.LOVABLE_API_KEY);

  let ai = null;
  if (openAiKey) {
    ai = {
      provider: "openai",
      apiKey: openAiKey,
      baseUrl: clean(env.OPENAI_BASE_URL || env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, ""),
      model: clean(env.AI_MODEL || env.OPENAI_MODEL || "gpt-4o-mini"),
    };
  } else if (gatewayKey) {
    ai = {
      provider: "gateway",
      apiKey: gatewayKey,
      baseUrl: clean(env.AI_BASE_URL || "https://ai.gateway.lovable.dev/v1").replace(/\/+$/, ""),
      model: clean(env.AI_MODEL || "google/gemini-2.5-flash"),
    };
  }

  return {
    port: Number(clean(env.PORT) || 3000),
    host: "0.0.0.0",
    supabaseUrl,
    supabaseAnonKey,
    authConfigured: Boolean(supabaseUrl && supabaseAnonKey),
    ai,
    maxBodyBytes: Number(clean(env.MAX_BODY_BYTES) || 512_000),
    // Extra browser origins allowed to call the API (comma separated).
    corsOrigins: clean(env.CORS_ORIGINS)
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}

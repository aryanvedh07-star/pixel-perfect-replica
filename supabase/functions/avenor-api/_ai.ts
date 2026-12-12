export interface AiResult {
  text: string;
  provider: "gateway" | "local";
}

interface GatewayResponse {
  choices?: Array<{ message?: { content?: string } }>;
  error?: { message?: string };
}

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-2.5-flash";
const TIMEOUT_MS = 45_000;

export async function runAi(
  system: string,
  user: string,
  fallback: () => string,
): Promise<AiResult> {
  const key = Deno.env.get("LOVABLE_API_KEY");
  if (!key) return { text: fallback(), provider: "local" };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.4,
        max_tokens: 1200,
      }),
      signal: controller.signal,
    });
    if (!response.ok) return { text: fallback(), provider: "local" };
    const value = (await response.json()) as GatewayResponse;
    const text = value.choices?.[0]?.message?.content?.trim();
    if (!text) return { text: fallback(), provider: "local" };
    return { text, provider: "gateway" };
  } catch {
    return { text: fallback(), provider: "local" };
  } finally {
    clearTimeout(timer);
  }
}

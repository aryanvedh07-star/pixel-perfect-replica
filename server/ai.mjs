// Server-side AI provider access. The key never leaves the server; when no key is
// configured the caller falls back to the deterministic analyzers in analysis.mjs
// and labels the response provider as "local".

export class AiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "AiError";
    this.status = status;
  }
}

const FRIENDLY_STATUS = {
  401: "The configured AI provider rejected the server credentials.",
  403: "The configured AI provider denied access to the requested model.",
  404: "The configured AI model was not found by the provider.",
  429: "The AI provider rate limit or quota was reached. Try again later.",
};

export async function generateText(config, { system, prompt, maxTokens = 900, temperature = 0.2, timeoutMs = 45_000 }) {
  if (!config.ai) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${config.ai.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.ai.apiKey}`,
      },
      body: JSON.stringify({
        model: config.ai.model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new AiError(FRIENDLY_STATUS[response.status] ?? `The AI provider returned HTTP ${response.status}.`, response.status);
    }

    const payload = await response.json();
    const text = payload?.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) {
      throw new AiError("The AI provider returned an empty completion.", 502);
    }
    return { text: text.trim(), provider: config.ai.provider };
  } catch (error) {
    if (error instanceof AiError) throw error;
    if (controller.signal.aborted) throw new AiError("The AI provider did not respond in time.", 504);
    throw new AiError("The AI provider could not be reached from the server.", 502);
  } finally {
    clearTimeout(timer);
  }
}

/** Provider label used in responses: "local" means deterministic, no AI involved. */
export function providerLabel(config) {
  return config.ai ? config.ai.provider : "local";
}

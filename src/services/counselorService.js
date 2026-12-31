const API_URL = import.meta.env.VITE_COUNSEL_API_URL?.trim() ||
  "https://sachin21112004-dreamflow-ai.hf.space/counsel";

const legacyFailures = [
  "An error occurred during streaming.",
  "I'm sorry, I'm encountering an unexpected error while processing your request. Please try again.",
];

function checkReply(text) {
  if (!text.trim()) throw new Error("Sancara returned an empty reply.");
  if (legacyFailures.includes(text.trim())) throw new Error("The model failed to generate a reply.");
}

/**
 * @param {string} query
 * @param {string} sessionId
 * @param {(chunk: string) => void} onChunk
 * @param {{signal?: AbortSignal, apiUrl?: string, timeoutMs?: number, assistant?: object}} options
 */
export async function streamBotResponse(query, sessionId, onChunk, { signal, apiUrl = API_URL, timeoutMs = 45_000, assistant } = {}) {
  if (!query.trim() || !sessionId) throw new Error("The message and session are required.");

  const controller = new AbortController();
  const cancel = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", cancel, { once: true });
  if (signal?.aborted) cancel();

  let timer;
  const resetTimeout = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(new Error("Sancara took too long to reply.")), timeoutMs);
  };
  resetTimeout();

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json", Accept: "text/plain" },
      body: JSON.stringify({ query, session_id: sessionId, assistant }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Sancara returned HTTP ${response.status}.`);
    if (response.headers.get("content-type")?.includes("text/html")) {
      throw new Error("The AI endpoint returned a web page.");
    }

    if (!response.body) {
      const text = await response.text();
      checkReply(text);
      onChunk(text);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let prefix = "";
    let streaming = false;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        resetTimeout();
        const chunk = decoder.decode(value, { stream: true });
        if (!streaming) {
          prefix += chunk;
          if (legacyFailures.some((failure) => failure.startsWith(prefix.trim()))) continue;
          streaming = true;
          onChunk(prefix);
          prefix = "";
        } else if (chunk) onChunk(chunk);
      }
      const last = prefix + decoder.decode();
      if (!streaming) checkReply(last);
      if (last) onChunk(last);
    } finally {
      reader.releaseLock();
    }
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

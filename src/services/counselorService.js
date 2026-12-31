const API_URL = import.meta.env.VITE_COUNSEL_API_URL?.trim() ||
  "https://sachin21112004-dreamflow-ai.hf.space/counsel";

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
      if (!text.trim()) throw new Error("Sancara returned an empty reply.");
      onChunk(text);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let receivedText = false;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        resetTimeout();
        const chunk = decoder.decode(value, { stream: true });
        receivedText ||= Boolean(chunk.trim());
        if (chunk) onChunk(chunk);
      }
      const last = decoder.decode();
      if (last) onChunk(last);
      if (!receivedText && !last.trim()) throw new Error("Sancara returned an empty reply.");
    } finally {
      reader.releaseLock();
    }
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}

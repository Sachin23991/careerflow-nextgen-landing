import { normalizeCountedReply, requestedListCount } from "./answerQuality.js";
import { streamBotResponse } from "./counselorService";
import type { Message } from "../types/chat";

type ReplyContext = Pick<Message, "role" | "content">;
type AssistantTurn = {
  message: string;
  history: ReplyContext[];
  voice: boolean;
  expected_count: number | null;
  questions_only: boolean;
  draft?: string;
};

interface ReplyOptions {
  signal?: AbortSignal;
  voice?: boolean;
  history?: readonly ReplyContext[];
}

function recentContext(history: readonly ReplyContext[]) {
  return history.slice(-10).map(({ role, content }, index, recent) => ({
    role,
    content: content.slice(0, index === recent.length - 1 ? 6_000 : 2_400),
  }));
}

function legacyPrompt(turn: AssistantTurn) {
  return [
    "Latest request:\n" + turn.message,
    turn.history.length && "Recent turns for context (the latest request takes priority):\n" + JSON.stringify(turn.history),
    "Answer each clear request directly. Give actual questions, examples, or explanations when asked. " +
      "Infer obvious speech transcription mistakes from nearby words. If a phrase remains ambiguous, answer the other parts first, then ask one focused follow-up. " +
      "Keep the specific subject the user named. If a part is inappropriate, redirect it briefly and continue. " +
      "Write original exercises unless the user asks for published problems. Use a published title or identifier only if supported by the evidence. " +
      "Use retrieved material only if clearly relevant. Never say the user shared a link or file unless a user message contains it.",
    turn.voice && "Lead with a short conversational answer. Put longer details afterward. Keep links and code in the text.",
    turn.expected_count !== null && "Use a numbered list with exactly " + turn.expected_count + " distinct entries for the requested list.",
    turn.questions_only && "Start with the requested questions and leave out the solutions and introduction.",
    turn.draft && "The previous draft did not meet the requested list count. Replace it and preserve other requested parts.\nDraft:\n" + turn.draft,
  ].filter(Boolean).join("\n\n");
}

export class AnswerFormatError extends Error {
  constructor(readonly count: number) {
    super("Sancara couldn’t complete the " + count + "-item list. Try again.");
    this.name = "AnswerFormatError";
  }
}

export async function streamSancaraReply(
  query: string,
  sessionId: string,
  onChunk: (chunk: string) => void,
  { signal, voice = false, history = [] }: ReplyOptions = {},
) {
  signal?.throwIfAborted();
  const count = requestedListCount(query.replace(/^\s*(?:(?:um+|uh+|well)[,.]?\s+)+/i, ""));
  const onlyList = count !== null && /\b(?:only (?:the )?questions|questions? only|(?:without|no|skip the)\s+(?:answers?|solutions?))\b/i.test(query) &&
    !/\b(?:sources?|links?|also|and then)\b/i.test(query);
  const turn: AssistantTurn = {
    message: query,
    history: recentContext(history),
    voice,
    expected_count: count,
    questions_only: onlyList,
  };

  if (count === null) {
    await streamBotResponse(legacyPrompt(turn), sessionId, onChunk, { signal, assistant: turn });
    return;
  }

  let candidate = "";
  await streamBotResponse(legacyPrompt(turn), sessionId, (chunk: string) => { candidate += chunk; }, { signal, assistant: turn });
  let answer = normalizeCountedReply(candidate, count, { onlyList });
  if (!answer) {
    const repair = { ...turn, draft: candidate.slice(0, 8_000) };
    const repairId = sessionId + "-format-repair-" + Date.now().toString(36);
    let replacement = "";
    await streamBotResponse(legacyPrompt(repair), repairId, (chunk: string) => { replacement += chunk; }, { signal, assistant: repair });
    answer = normalizeCountedReply(replacement, count, { onlyList });
  }
  signal?.throwIfAborted();
  if (!answer) throw new AnswerFormatError(count);
  onChunk(answer);
}

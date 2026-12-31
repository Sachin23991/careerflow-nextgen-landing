/// <reference lib="es2022.intl" />
import { normalizeCountedReply, requestedListCount } from "./answerQuality.js";
import { streamBotResponse } from "./counselorService";
import { localLesson, visualRequest } from "./visualLesson";
import type { Message } from "../types/chat";
import { defaults, formats, languages } from "../config/assistant-preferences.js";

type ReplyContext = Pick<Message, "role" | "content">;
type AssistantTurn = {
  message: string;
  history: ReplyContext[];
  voice: boolean;
  visual: boolean;
  expected_count: number | null;
  questions_only: boolean;
  language?: string;
  format?: string;
  draft?: string;
};

interface ReplyOptions {
  signal?: AbortSignal;
  voice?: boolean;
  history?: readonly ReplyContext[];
  preferences?: typeof defaults;
}

function recentContext(history: readonly ReplyContext[]) {
  return history.slice(-10).map(({ role, content }, index, recent) => ({
    role,
    content: content.slice(0, index === recent.length - 1 ? 6_000 : 2_400),
  }));
}

function legacyPrompt(turn: AssistantTurn) {
  return [
    turn.history.length && "Recent context only:\n" + JSON.stringify(turn.history),
    turn.language && "Write in " + turn.language + " unless requested otherwise.",
    turn.format && "Default response format: " + turn.format + ".",
    turn.visual && "Give a brief takeaway followed by a two-column Markdown table. For a process use 2–8 rows of stage name and what changes. For comparable nonnegative quantities use label and number with the shared unit in the header. Use only supported values. Follow any explicit format instead.",
    turn.voice && "Infer clear transcription mistakes from context. If something remains ambiguous, answer the other parts first, then ask a focused follow-up.",
    turn.voice && "Lead with a short conversational answer. Put longer details afterward. Keep links and code in the text.",
    turn.expected_count !== null && "Use a numbered list with exactly " + turn.expected_count + " distinct entries for the requested list.",
    turn.questions_only && "Start with the requested questions and leave out the solutions and introduction.",
    turn.draft && "Replace this incomplete draft:\n" + turn.draft,
    turn.history.length || turn.draft ? "Latest request (takes priority):\n" + turn.message : turn.message,
  ].filter(Boolean).join("\n\n");
}

function wantsOneSentence(query: string) {
  return /(?:\bin (?:exactly |just |only )?(?:one|1|a single) sentence[.!?]*$|^(?:in )?(?:exactly |just |only )?(?:one|1|a single) sentence(?: only)?[,:.]\s)/i.test(query.trim()) &&
    !/\b(?:code|json|markdown|csv|table|sentences? (?:each|per)|then|also)\b/i.test(query);
}

function firstSentence(answer: string) {
  const text = answer.trim();
  // Preserve structured output and dangling clauses where extracting one sentence could change the meaning.
  if (typeof Intl.Segmenter === "undefined" || /^(?:[#>*-]|\d+\.)/.test(text)) return text;
  const segments = new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(text);
  const first = segments.containing(0)?.segment.trim();
  if (!first || first.length < 20 || /[\x60[\]]/.test(first) || !/[.!?।。！？]$/u.test(first) ||
      /\b(?:e\.g|i\.e|Dr|Mr|Mrs|Ms|Prof|etc)\.$/i.test(first)) return text;
  return first;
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
  { signal, voice = false, history = [], preferences = defaults }: ReplyOptions = {},
) {
  signal?.throwIfAborted();
  const count = requestedListCount(query.replace(/^\s*(?:(?:um+|uh+|well)[,.]?\s+)+/i, ""));
  const onlyList = count !== null && /\b(?:only (?:the )?questions|questions? only|(?:without|no|skip the)\s+(?:answers?|solutions?))\b/i.test(query) &&
    !/\b(?:sources?|links?|also|and then)\b/i.test(query);
  const turn: AssistantTurn = {
    message: query,
    history: recentContext(history),
    voice,
    visual: count === null && visualRequest(query) && !localLesson(query) && !wantsOneSentence(query),
    expected_count: count,
    questions_only: onlyList,
    language: preferences.language === "auto" ? undefined : languages[preferences.language],
    format: preferences.format === "auto" || count !== null ? undefined : formats[preferences.format],
  };

  if (count === null && wantsOneSentence(query)) {
    let answer = "";
    await streamBotResponse(legacyPrompt(turn), sessionId, (chunk) => { answer += chunk; }, { signal, assistant: turn });
    signal?.throwIfAborted();
    onChunk(firstSentence(answer));
    return;
  }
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

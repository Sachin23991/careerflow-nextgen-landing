/// <reference lib="es2022.intl" />
import { cleanReplyStream, normalizeCountedReply, requestedListCount } from "./answerQuality.js";
import { streamBotResponse } from "./counselorService";
import { lessonEvidence, localLesson, visualRequest } from "./visualLesson";
import type { Message } from "../types/chat";
import { defaults, formats, languages } from "../config/assistant-preferences.js";

type ReplyContext = Pick<Message, "role" | "content">;
type AssistantTurn = {
  message: string;
  history: ReplyContext[];
  voice: boolean;
  visual: boolean;
  visual_context?: string;
  expected_count: number | null;
  questions_only: boolean;
  one_sentence?: boolean;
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

function excerpt(content: string, limit: number) {
  if (content.length <= limit) return content;
  // Keep both the implementation and the trailing question or failing input.
  const omitted = "\n[… middle omitted …]\n";
  const head = Math.floor(limit * .65);
  return content.slice(0, head).replace(/[\uD800-\uDBFF]$/, "") + omitted +
    content.slice(head + omitted.length - limit).replace(/^[\uDC00-\uDFFF]/, "");
}

function recentContext(history: readonly ReplyContext[]) {
  const recent = history.slice(-10);
  const lastUser = recent.map(({ role }) => role).lastIndexOf("user");
  return recent.map(({ role, content }, index) => ({
    role,
    content: excerpt(content, index === lastUser || index === recent.length - 1 ? 6_000 : 2_400),
  }));
}

const snippet = /(?:^\s*(?:\x60{3}|~~~|#include\s*[<"]|(?:async\s+)?(?:def|function|class)\s+\w+)|[;{}]\s*$)/im;
const review = /\b(?:debug(?:ging)?|(?:review|fix|check|explain) (?:my |this |the )?code|stack trace|compiler error|wrong answer|runtime error)\b/i;

function legacyContext(turn: AssistantTurn) {
  // The old endpoint routes on its entire query, including quoted history. A
  // standalone explanation must not inherit a web search or code review.
  const request = turn.message.trim();
  const independent = /^(?:please\s+)?(?:explain|define|compare|what (?:is|are)|how (?:does|do)|tell me about)\s+\S/i;
  const reference = /\b(?:it|its|this|that|these|those|they|them|their|he|she|his|her|we|our|above|again|same|previous|earlier|first|second|last|more|another|further|your|my|you|such|instead|also|next|each|both|why|(?:step|question|point|example|item|option) \d+)\b/i;
  const staleSearch = turn.history.some(({ content }) =>
    /\b(?:latest|salary|current|sources?|verify|cite|web search|trends?|statistics|outlook)\b/i.test(content));
  if (staleSearch && independent.test(request) && !reference.test(request) && !snippet.test(request)) return [];
  return turn.history;
}

function pendingApproaches(query: string, history: readonly ReplyContext[]) {
  const [request, clarification] = history.slice(-2);
  if (request?.role !== "user" || clarification?.role !== "assistant" ||
      !snippet.test(query) || /\b(?:only|instead|forget|skip|just)\b/i.test(query) ||
      !/\bapproach(?:es)?\b/i.test(request.content) ||
      !/\b(?:send|paste|share|provide|see|show)\b.{0,65}\b(?:code|snippet|implementation)\b/i.test(clarification.content)) return null;
  const count = requestedListCount(request.content);
  return count && !normalizeCountedReply(clarification.content, count) ? count : null;
}

function legacyPrompt(turn: AssistantTurn) {
  // The hosted legacy router treats "latest" and "cite" anywhere in a message
  // as requests for web research. Keep those words out of our own wrapper.
  const context = legacyContext(turn);
  const coding = snippet.test(turn.message) || review.test(turn.message) ||
    context.slice(-3).some(({ role, content }) => role === "user" && (snippet.test(content) || review.test(content)));
  return [
    context.length && "Recent context only:\n" + JSON.stringify(context),
    coding && "For code review, lead with a short verdict. Check the actual operations even if a prior reply was wrong. For a bug, quote the exact expression, demonstrate a failing input or diagnostic, then give the minimal fix. Check that the suggested change is not already present. Separate conditional risks from proven defects. If correct, give one reason. Ask for a failing case only when needed to diagnose a reported failure. Never claim execution without test results. Give any requested approaches as distinct efficient algorithms with costs, even if code is still missing. Avoid boilerplate.",
    turn.language && "Write in " + turn.language + " unless requested otherwise.",
    turn.format && "Default response format: " + turn.format + ".",
    turn.visual_context && "The user can see an interactive tree. Each edge has length one. Each distance row follows the given node order. Use those exact values. Explain changes by comparing the rows, including the two roots themselves. Keep the reply concise and omit ASCII diagrams and internal field names.\n" + turn.visual_context,
    turn.visual && "Give a brief takeaway followed by a two-column Markdown table. For a process use 2–8 rows of stage name and what changes. For comparable nonnegative quantities use label and number with the shared unit in the header. Use only supported values. Follow any explicit format instead.",
    turn.voice && "Infer clear transcription mistakes from context. If something remains ambiguous, answer the other parts first, then ask a focused follow-up.",
    turn.voice && "Lead with a short conversational answer. Put longer details afterward. Keep links and code in the text.",
    turn.expected_count !== null && "Use a numbered list with exactly " + turn.expected_count + " distinct entries for the requested list. Answer any other parts in separate paragraphs.",
    turn.questions_only && "Start with the requested questions. Give distinct solvable tasks, each with a clear goal and enough input detail. Ensure each task actually uses the requested concept and its result can change with the variable being studied. Leave out solutions, hints, introduction and closing remarks.",
    turn.one_sentence && "Write exactly one complete plain sentence that directly answers the question. No heading, table, list or preamble.",
    turn.draft && !turn.one_sentence && "Replace this incomplete draft:\n" + turn.draft,
    context.length || turn.draft ? "User request (takes priority):\n" + turn.message : turn.message,
  ].filter(Boolean).join("\n\n");
}

function wantsOneSentence(query: string) {
  return /(?:\bin (?:exactly |just |only )?(?:one|1|a single) sentence[.!?]*$|^(?:in )?(?:exactly |just |only )?(?:one|1|a single) sentence(?: only)?[,:.]\s)/i.test(query.trim()) &&
    !/\b(?:code|json|markdown|csv|table|sentences? (?:each|per)|then|also)\b/i.test(query);
}

function firstSentence(answer: string) {
  const text = answer.trim().replace(/^\s*(?:[-*]|1[.)])\s+/, "");
  if (!text || /^(?:[#>|]|\x60{3}|~~~)/.test(text)) return null;
  if (typeof Intl.Segmenter === "undefined") return /^[^\n.!?।。！？]+[.!?।。！？]?$/.test(text) ? text : null;
  const segments = new Intl.Segmenter(undefined, { granularity: "sentence" }).segment(text);
  const first = segments.containing(0)?.segment.trim();
  if (!first || /^(?:sure|of course|certainly|here(?:'s| is| are)\b)/i.test(first) ||
      /[:：]$/.test(first) || (first !== text && !/[.!?।。！？]["'”’)]?$/u.test(first)) ||
      /\b(?:e\.g|i\.e|Dr|Mr|Mrs|Ms|Prof|etc)\.$/i.test(first)) return null;
  return first;
}

export class AnswerFormatError extends Error {
  constructor(readonly count: number | null) {
    super(count === null ? "Sancara couldn’t fit this answer into one sentence. Try again." :
      "Sancara couldn’t complete the " + count + "-item list. Try again.");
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
  const count = requestedListCount(query.replace(/^\s*(?:(?:um+|uh+|well)[,.]?\s+)+/i, "")) ??
    pendingApproaches(query, history);
  const onlyList = count !== null && /\b(?:only (?:the )?questions|questions? only|(?:without|no|skip the)\s+(?:answers?|solutions?))\b/i.test(query) &&
    !/\b(?:sources?|links?|also|and then)\b/i.test(query);
  const oneSentence = count === null && wantsOneSentence(query);
  const visual = count === null && !oneSentence && visualRequest(query);
  const lesson = count === null && !oneSentence ? localLesson(query) : undefined;
  const turn: AssistantTurn = {
    message: query,
    history: recentContext(history),
    voice,
    visual: visual && !lesson,
    visual_context: lessonEvidence(lesson),
    one_sentence: oneSentence || undefined,
    expected_count: count,
    questions_only: onlyList,
    language: preferences.language === "auto" ? undefined : languages[preferences.language],
    format: preferences.format === "auto" || count !== null || oneSentence ? undefined : formats[preferences.format],
  };

  async function generate(request: AssistantTurn, id: string, emit: (chunk: string) => void) {
    const stream = cleanReplyStream(emit);
    await streamBotResponse(legacyPrompt(request), id, stream.push, { signal, assistant: request });
    signal?.throwIfAborted();
    stream.finish();
  }
  if (count === null && !oneSentence) {
    await generate(turn, sessionId, onChunk);
    return;
  }

  let candidate = "";
  await generate(turn, sessionId, (chunk) => { candidate += chunk; });
  const validate = (reply: string) => count === null ? firstSentence(reply) : normalizeCountedReply(reply, count, { onlyList });
  let answer = validate(candidate);
  if (!answer) {
    signal?.throwIfAborted();
    const repair = { ...turn, draft: candidate.slice(0, 8_000) };
    const repairId = sessionId + "-format-repair-" + Date.now().toString(36);
    let replacement = "";
    await generate(repair, repairId, (chunk) => { replacement += chunk; });
    answer = validate(replacement);
  }
  signal?.throwIfAborted();
  if (!answer) throw new AnswerFormatError(count);
  onChunk(answer);
}

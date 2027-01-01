const numberWords = [
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];
const itemKinds = "questions?|problems?|exercises?|examples?|tips?|steps?|reasons?|ideas?|options?|bullet(?: points?)?|tasks?|recommendations?|points?|fix(?:es)?|mistakes?|ways|answers?|solutions?|approach(?:es)?";
const modifiers = "practice|interview|coding|behavioral|technical|numbered|short|beginner|intermediate|advanced|" +
  "common|distinct|sample|different|follow-up|resume|actionable|dfs|bfs|rerooting|tree|graph|dynamic programming";
const listCount = new RegExp(
  "\\b(\\d{1,2}|" + numberWords.join("|") + ")\\s+" +
    "(?:(?:" + modifiers + ")\\s+){0,5}" +
    "(" + itemKinds + ")\\b",
  "gi",
);

/** @param {string} query */
export function requestedListCount(query) {
  const request = query.trim().replace(/[’‘]/g, "'")
    .replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\1\s*$|(?![\s\S]))/gm, "")
    .replace(/`[^`\n]*`/g, "");
  if (/\b(?:as|in|format(?:ted)? (?:as|in))\s+(?:an?\s+)?(?:json|csv|xml|(?:markdown\s+)?table|unnumbered list)\b|\bone (?:question|item) at a time\b/i.test(request)) return null;
  const requestStart = /(?:^|[.!?]\s+|\n)(?:please\s+)?(?:give|list|write|generate|create|make|suggest|show|provide|share|prepare|draft|offer|recommend|name|ask|I (?:want|need|would like)|(?:can|could|would) you (?:give|list|write|generate|create|suggest|show|provide|share|prepare|ask)|(?:(?:the\s+)?(?:top|best)|\d{1,2}))\b/i;
  if (!requestStart.test(request)) return null;
  const matches = [...request.matchAll(listCount)].filter((match) => {
    const preceding = request.slice(0, match.index);
    return !/(?:\b(?:at least|at most|up to|no more than|no fewer than|about|around|roughly|between|or)|\d+\s*[-–]\s*)\s*$/i.test(preceding);
  });
  if (matches.length !== 1) return null;
  const count = Number(matches[0][1]) || numberWords.indexOf(matches[0][1].toLowerCase()) + 1;
  return count >= 1 && count <= 50 ? count : null;
}

const orderedItem = /^ {0,3}(\d{1,3})[.)]\s+(\S.*)$/;
const labeledItem = /^ {0,3}(?:[-*+]\s+)?\*\*(?:Question|Problem|Example|Tip|Step|Item)\s+(\d{1,3})(?::\*\*|\*\*:)\s*(\S.*)$/i;
const bulletItem = /^ {0,3}[-*+]\s+(\S.*)$/;
const artifact = /^(?:\*\*)?(?:Edit|svg|svgComparison)(?:\*\*)?$/i;
const sources = /^(?:#{1,6}\s+)?(?:\*\*)?(?:[📚📖🔗]\s*)?(?:Sources|References|Further reading)[\s:]*?(?:\*\*)?\s*:?$/iu;
const fence = /^ {0,3}(\x60{3,}|~{3,})/;

/** Strip only known UI debris and empty lead-ins at the start of an answer.
 * Hold a possible split prefix until we know whether it is real content.
 * @param {(chunk:string) => void} emit
 */
export function cleanReplyStream(emit) {
  const fillers = ["here are the requested items:", "**edit**", "**svg**", "svg", "**svgcomparison**"];
  let pending = "";
  let started = false;
  function push(chunk) {
    if (started) return emit(chunk);
    pending += chunk;
    while (pending) {
      const end = pending.indexOf("\n");
      const line = (end < 0 ? pending : pending.slice(0, end)).trim().toLowerCase();
      if (end < 0 && pending.length < 100 && fillers.some((filler) => filler.startsWith(line))) return;
      if (end >= 0 && (!line || fillers.includes(line))) {
        pending = pending.slice(end + 1);
        continue;
      }
      started = true;
      emit(pending);
      pending = "";
    }
  }
  return { push, finish() { if (pending.trim()) emit(pending); } };
}

/**
 * Validate one completed list. Ignore fenced code and a trailing sources section.
 * @param {string} reply
 * @param {number} expected
 * @param {{onlyList?: boolean}} options
 */
export function normalizeCountedReply(reply, expected, { onlyList = false } = {}) {
  const lines = reply.trim().split(/\r?\n/);
  const items = [];
  const artifactLines = new Set();
  let fenceMarker = "";
  let sourcesStart = -1;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const delimiter = line.match(fence)?.[1];
    if (fenceMarker) {
      if (delimiter?.startsWith(fenceMarker) && line.trim() === delimiter) fenceMarker = "";
      continue;
    }
    if (delimiter) {
      fenceMarker = delimiter;
      continue;
    }
    if (artifact.test(line.trim())) artifactLines.add(index);
    if (items.length && sources.test(line.trim())) {
      sourcesStart = index;
      break;
    }
    const ordered = line.match(orderedItem) ?? line.match(labeledItem);
    const bullet = line.match(bulletItem);
    if (ordered) items.push({ index, number: Number(ordered[1]), text: ordered[2] });
    else if (bullet) items.push({ index, number: null, text: bullet[1] });
  }

  if (fenceMarker || items.length !== expected) return null;
  const numbered = items[0].number !== null;
  if (items.some((item, index) => item.number !== (numbered ? index + 1 : null))) return null;
  const unique = new Set(items.map((item) => item.text.toLowerCase().replace(/[*_\x60]+/g, "")
    .replace(/^(?:question|problem|exercise|item)\s+\d+\s*[:.)-]\s*/, "")
    .replace(/[.?!]+$/, "").replace(/\s+/g, " ").trim()));
  if (unique.size !== expected) return null;

  const prefix = lines.slice(0, items[0].index).filter((_, index) => !artifactLines.has(index)).join("\n").trim();
  let bodyEnd = sourcesStart < 0 ? lines.length : sourcesStart;
  if (sourcesStart >= 0) {
    while (bodyEnd > 0 && !lines[bodyEnd - 1].trim()) bodyEnd--;
    if (bodyEnd > 0 && /^(?:-{3,}|\*{3,}|_{3,})$/.test(lines[bodyEnd - 1].trim())) bodyEnd--;
  }
  const body = items.map((item, index) => {
    const end = items[index + 1]?.index ?? bodyEnd;
    const continuation = lines.slice(item.index + 1, end).join("\n").trimEnd();
    return (index + 1) + ". " + item.text + (continuation ? "\n" + continuation : "");
  }).join("\n");
  if (onlyList) {
    if (/^\s*(?:[-*]\s+|#{1,4}\s+)?\**(?:answers?|solutions?|hints?)(?:\**\s*:|\**\s*$)/im.test(body)) return null;
    return body;
  }
  const references = sourcesStart < 0 ? "" : lines.slice(sourcesStart).join("\n");
  return [prefix, body, references].filter(Boolean).join("\n\n");
}

/** @param {string} markdown */
export function questionBankBody(markdown) {
  return markdown.trim().replace(/^# [^\r\n]+\r?\n\s*/, "");
}

export type TreeEdge = [string, string];
export type Lesson =
  | { kind: "chart"; title: string; items: { label: string; value: number; display: string }[] }
  | { kind: "steps"; items: { label: string; detail: string }[] }
  | { kind: "tree"; edges: TreeEdge[]; example: boolean };

function excludesVisual(text: string) {
  return /\b(?:no|without|skip|don't (?:show|use)|do not (?:show|use))\s+(?:a\s+)?(?:visual\w*|charts?|diagrams?)\b|\b(?:text|questions?|code) only\b/i.test(text);
}

export function visualRequest(text: string) {
  if (excludesVisual(text)) return false;
  return /\b(?:visuali[sz]\w*|visually|diagram|flowchart|bar chart|interactive (?:example|lesson)|teach me|walk me through|explain step by step)\b/i.test(text);
}

function clean(text: string) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*|\x60/g, "").trim();
}

function cells(line: string) {
  return line.trim().replace(/^\||\|$/g, "").split("|").map(clean);
}

// Use the same table for the interactive view, text export and conversation history.
export function lessonFromAnswer(content: string): Lesson | undefined {
  const text = content.replace(/^ {0,3}(\x60{3}|~~~)[^\n]*\n[\s\S]*?(?:\n {0,3}\1[^\n]*|$(?![\s\S]))/gm, "");
  const lines = text.split(/\r?\n/);
  const divider = lines.findIndex((line) => {
    if (!line.includes("|")) return false;
    const columns = cells(line);
    return columns.length === 2 && columns.every((value) => /^:?-{3,}:?$/.test(value));
  });
  if (divider > 0) {
    const headers = cells(lines[divider - 1]);
    const rows: string[][] = [];
    for (const line of lines.slice(divider + 1)) {
      if (!line.includes("|")) break;
      const row = cells(line);
      if (row.length !== 2 || !row[0] || !row[1] || rows.length >= 12) return;
      rows.push(row);
    }
    if (headers.length !== 2 || rows.length < 2) return;
    const percent = rows[0][1].endsWith("%");
    if (rows.every(([, value]) => /^\d+(?:\.\d+)?%?$/.test(value) &&
        percent === value.endsWith("%") && Number.isFinite(parseFloat(value)))) {
      return {
        kind: "chart", title: headers[1],
        items: rows.map(([label, display]) => ({ label, value: parseFloat(display), display })),
      };
    }
    if (rows.some(([label, detail]) => label.length > 80 || detail.length > 500)) return;
    return { kind: "steps", items: rows.map(([label, detail]) => ({ label, detail })) };
  }
  const items: { label: string; detail: string }[] = [];
  for (const line of lines) {
    const match = line.match(/^\s{0,2}(?:\d+[.)]|[-*])\s+(.+)/);
    if (!match) {
      if (items.length && line.trim()) break;
      continue;
    }
    const [label, ...detail] = clean(match[1]).split(/:\s+| [–—] /);
    if (!label || !detail.length || label.length > 80 || items.length >= 12) return;
    items.push({ label, detail: detail.join(": ") });
  }
  if (items.length >= 2) return { kind: "steps", items };
  items.length = 0;
  const sections = text.split(/^#{2,4}\s+/m).slice(1);
  if (sections.length < 2 || sections.length > 8) return;
  for (const section of sections) {
    const [label, ...body] = section.trim().split(/\r?\n/);
    const detail = clean(body.join(" "));
    if (!label || label.length > 80 || !detail || detail.length > 500) return;
    items.push({ label: clean(label), detail });
  }
  if (items.length) return { kind: "steps", items };
}

export function localLesson(request: string) {
  const tree = treeLesson(request);
  if (tree) return tree;
  if (!visualRequest(request)) return;
  if (request.includes("|")) return lessonFromAnswer(request);
  // Explicit label/value pairs can be charted immediately, even if the model is unavailable.
  const data = request.match(/(?:bar chart|visuali[sz]e|compare|chart)\s*:\s*([^\n]+)$/i)?.[1];
  if (!data) return;
  const entries = data.split(/[,;]\s*/);
  if (entries.length < 2 || entries.length > 12) return;
  const rows: string[] = [];
  for (const entry of entries) {
    const pair = entry.trim().match(/^([^:=|]{1,48})\s*[:=]\s*(\d+(?:\.\d+)?%?)$/);
    if (!pair) return;
    rows.push(pair[1].trim() + " | " + pair[2]);
  }
  const lesson = lessonFromAnswer("Label | Comparison\n--- | ---\n" + rows.join("\n"));
  return lesson?.kind === "chart" ? lesson : undefined;
}

export function rootTree(edges: TreeEdge[], root: string) {
  const neighbors = new Map<string, string[]>();
  for (const [a, b] of edges) {
    if (!neighbors.has(a)) neighbors.set(a, []);
    if (!neighbors.has(b)) neighbors.set(b, []);
    neighbors.get(a)!.push(b);
    neighbors.get(b)!.push(a);
  }
  if (!neighbors.has(root) || neighbors.size !== edges.length + 1) return;
  const levels: string[][] = [];
  const distances = new Map<string, number>();
  const sizes = new Map<string, number>();
  function visit(id: string, depth: number) {
    distances.set(id, depth);
    (levels[depth] ??= []).push(id);
    let size = 1;
    for (const next of neighbors.get(id)!) {
      if (!distances.has(next)) size += visit(next, depth + 1);
    }
    sizes.set(id, size);
    return size;
  }
  if (visit(root, 0) !== neighbors.size) return;
  const sum = Array.from(distances.values()).reduce((total, depth) => total + depth, 0);
  return { levels, distances, sizes, sum };
}

// Interactive diagrams are limited to nine nodes. Compute every row directly
// so the displayed arithmetic is independent of any model-generated formula.
export function distanceRows(edges: TreeEdge[]) {
  const nodes = [...new Set(edges.flat())];
  const rows = nodes.map((root) => {
    const tree = rootTree(edges, root)!;
    return { root, distances: nodes.map((node) => tree.distances.get(node)!), sum: tree.sum };
  });
  return { nodes, rows };
}

export function lessonEvidence(lesson: Lesson | undefined) {
  if (lesson?.kind !== "tree") return;
  const { nodes, rows } = distanceRows(lesson.edges);
  return JSON.stringify({
    diagram: lesson.example ? "Illustrative example, not supplied by the user" : "User's unweighted tree",
    edges: lesson.edges,
    initial_root: nodes[0],
    distance_columns: nodes,
    rows,
  });
}

export function treeLesson(request: string): Extract<Lesson, { kind: "tree" }> | undefined {
  if (!/\bre[- ]?root(?:ing)?\b/i.test(request) || !/\b(?:tree|dfs|dp|nodes?|edges?)\b/i.test(request) ||
      excludesVisual(request) || /\b(?:questions?|problems?|practice|weighted)\b/i.test(request)) return;
  const data = request.match(/\[\s*\[[\s\S]*?\]\s*\]/)?.[0];
  if (!data) {
    if (/\d\s*[-,→]\s*\d|weighted|edges?\s*:/i.test(request)) return;
    return { kind: "tree", example: true, edges: [["A","B"],["A","C"],["B","D"],["B","E"],["C","F"]] };
  }
  try {
    const rows: unknown = JSON.parse(data);
    if (!Array.isArray(rows) || !rows.length || rows.length > 8) return;
    const edges: TreeEdge[] = [];
    for (const row of rows) {
      if (!Array.isArray(row) || row.length !== 2 || !row.every((id) =>
        (typeof id === "string" || typeof id === "number") && /^[a-zA-Z0-9]{1,3}$/.test(String(id)))) return;
      edges.push([String(row[0]), String(row[1])]);
    }
    if (rootTree(edges, edges[0][0])) return { kind: "tree", edges, example: false };
  } catch {
    // Keep the ordinary assistant response for incomplete or invalid edge lists.
  }
}

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { normalizeCountedReply, questionBankBody, requestedListCount } from "../src/services/answerQuality.js";

const root = new URL("../model-training/", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8").replace(/\r\n/g, "\n");
const systemInstruction = { parts: [{ text: read("system-prompt.md").trim() }] };
const prompts = new Set();
const ids = new Set();

function loadSplit(directory) {
  const files = readdirSync(new URL(directory + "/", root)).filter((name) => name.endsWith(".md")).sort();
  return files.flatMap((file) => {
    const markdown = read(directory + "/" + file);
    const sections = markdown.split(/^## ([a-z][a-z0-9-]+)\s*$/gm);
    if (sections.length < 3) throw new Error(file + " has no examples.");
    const examples = [];
    for (let index = 1; index < sections.length; index += 2) {
      const id = sections[index];
      const match = sections[index + 1].trim().match(/^### User\s*\n([\s\S]+?)\n### Assistant\s*\n([\s\S]+)$/);
      if (!match || !match[1].trim() || !match[2].trim()) {
        throw new Error(id + " must have a user request and an assistant answer.");
      }
      const user = match[1].trim();
      const userKey = user.toLowerCase().replace(/\s+/g, " ");
      if (ids.has(id) || prompts.has(userKey)) throw new Error(id + " duplicates another example.");
      ids.add(id);
      prompts.add(userKey);

      const originalAnswer = match[2].trim();
      const bank = originalAnswer.match(/^\{\{question-bank:([a-z][a-z0-9-]+)\}\}$/);
      let answer = bank ? questionBankBody(read("question-banks/" + bank[1] + ".md")) : originalAnswer;
      if (answer.includes("{{question-bank:")) throw new Error(id + " has an unresolved question bank.");
      const count = requestedListCount(user);
      if (count !== null) {
        answer = normalizeCountedReply(answer, count);
        if (!answer) throw new Error(id + " must contain exactly " + count + " distinct items.");
      }

      examples.push(JSON.stringify({
        systemInstruction,
        contents: [
          { role: "user", parts: [{ text: user }] },
          { role: "model", parts: [{ text: answer }] },
        ],
      }));
    }
    return examples;
  });
}

const training = loadSplit("examples");
const validation = loadSplit("validation");
if (!training.length || !validation.length) throw new Error("Both dataset splits must contain examples.");
mkdirSync(new URL("datasets/", root), { recursive: true });
writeFileSync(new URL("datasets/train.vertex.jsonl", root), training.join("\n") + "\n");
writeFileSync(new URL("datasets/validation.vertex.jsonl", root), validation.join("\n") + "\n");
console.log("Exported " + training.length + " training examples and " + validation.length + " held-out examples.");

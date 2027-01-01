import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { normalizeCountedReply, requestedListCount } from "@/services/answerQuality.js";
import { streamBotResponse } from "@/services/counselorService";
import { AnswerFormatError, streamSancaraReply } from "@/services/sancaraReply";

vi.mock("@/services/counselorService", () => ({ streamBotResponse: vi.fn() }));
const provider = vi.mocked(streamBotResponse);
const originalRequest = "give me the best 10 question on the rerooting tree and the topic is dfs";
const coachingRequest = "Give me exactly three actionable tips for a junior QA interview.";
const sourcedFollowUp = "give me some practicve question from mutliple webpagfes regarding this topic";
const generatedQuestions = Array.from({ length: 10 }, (_, index) => (index + 1) + ". How would you handle case " + (index + 1) + "?").join("\n");

beforeEach(() => { provider.mockReset(); });
afterEach(cleanup);

function mockReply(...chunks: string[]) {
  provider.mockImplementationOnce(async (_query, _id, onChunk) => {
    chunks.forEach((chunk) => onChunk(chunk));
  });
}

describe("Sancara answer quality", () => {
  it("drops stale legacy search triggers on topic changes and keeps references intact", async () => {
    const history = [
      { role: "user" as const, content: "What is the latest salary for a junior designer?" },
      { role: "assistant" as const, content: "Salaries vary by city." },
    ];
    mockReply("Stacks are LIFO while queues are FIFO.");
    await streamSancaraReply("Explain stacks and queues in one sentence.", "change", vi.fn(), {
      history, preferences: { language: "auto", format: "bullets", tone: "natural" },
    });
    expect(provider.mock.calls[0][0]).not.toMatch(/salary|latest|bullet points/i);
    expect(provider.mock.calls[0][3]?.assistant).toMatchObject({ history, one_sentence: true });
    mockReply("Location changes the available roles.");
    await streamSancaraReply("Explain that in simpler words.", "change", vi.fn(), { history });
    expect(provider.mock.calls[1][0]).toContain("junior designer");
  });

  it("repairs a table when a single sentence was requested", async () => {
    mockReply("| A | B |\n|---|---|\n| LIFO | FIFO |");
    mockReply("A stack removes the newest entry while a queue removes the oldest.");
    const output = vi.fn();
    await streamSancaraReply("Compare stacks and queues in one sentence.", "short", output);
    expect(output).toHaveBeenCalledExactlyOnceWith("A stack removes the newest entry while a queue removes the oldest.");
    expect(provider.mock.calls[1][3]?.assistant).toMatchObject({ one_sentence: true });
  });

  it("shares the exact tree on screen and computed distance totals", async () => {
    mockReply("The middle node has a total distance of two.");
    await streamSancaraReply("Visualize tree rerooting [[1,2],[2,3]]", "tree", vi.fn());
    const turn = provider.mock.calls[0][3]?.assistant as { visual_context: string };
    expect(JSON.parse(turn.visual_context).rows).toEqual([
      { root: "1", distances: [0, 1, 2], sum: 3 },
      { root: "2", distances: [1, 0, 1], sum: 2 },
      { root: "3", distances: [2, 1, 0], sum: 3 },
    ]);
    expect(provider.mock.calls[0][0]).toContain(turn.visual_context);
  });

  it("removes split filler from the opening only, retaining code and cancellation", async () => {
    mockReply("**Ed", "it**\nsvg\n**svgComparison**\nHere are the reque", "sted items:\n\nUse this:\n", "~~~\nsvg\n~~~");
    const output = vi.fn();
    await streamSancaraReply("Show a snippet.", "code", output);
    expect(output.mock.calls.flat().join("")).toBe("Use this:\n~~~\nsvg\n~~~");
    const controller = new AbortController();
    provider.mockImplementationOnce(async (_query, _id, emit) => { emit("1. Partial"); controller.abort(); });
    await expect(streamSancaraReply("Give me two practice problems.", "abort", vi.fn(), { signal: controller.signal }))
      .rejects.toHaveProperty("name", "AbortError");
    expect(provider).toHaveBeenCalledTimes(2);
  });

  it("ignores quoted code when counting and rejects disguised duplicates and leaked solutions", () => {
    expect(requestedListCount("Give me two approaches.\n~~~python\nprint('give me 3 questions')\n~~~")).toBe(2);
    expect(normalizeCountedReply("1. Question 1: Define X.\n2. Question 2: Define X?", 2)).toBeNull();
    expect(normalizeCountedReply("1. What changes?\n2. Why?\n**Answer:** Nothing.", 2, { onlyList: true })).toBeNull();
  });

  it("lets a reader wrap or copy just the code, retaining its indentation", async () => {
    mockReply("Try this.\n\n~~~python\ndef test():\n    return 42\n~~~");
    const user = userEvent.setup();
    render(<ChatInterface owner={null} sessionId={null} onEngage={vi.fn()} onNewSessionStarted={vi.fn()} onMessagesChange={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Code" }));
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    await user.paste("def test(): pass");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    const wrap = await screen.findByRole("button", { name: "Wrap code" }, { timeout: 5000 });
    await user.click(wrap);
    expect(wrap).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Copy code" }));
    expect(await navigator.clipboard.readText()).toBe("def test():\n    return 42");
  }, 15000);

  it("answers the independent request for two approaches while asking for missing code", async () => {
    const request = "Help me debug this code. Explain what’s going wrong and how to fix it.\ngive me 2 dfs approach";
    const answer = "1. Use recursive DFS.\n2. Use an explicit stack.\n\nCould you share the code?";
    mockReply(answer);
    const receive = vi.fn();
    await streamSancaraReply(request, "debug", receive);
    expect(receive).toHaveBeenCalledWith(answer);
    expect(provider.mock.calls[0][3]?.assistant).toMatchObject({ message: request, expected_count: 2 });
    expect(provider.mock.calls[0][0]).toContain("even if code is still missing");
  });

  it("retains the user's implementation after an assistant response and asks for evidence", async () => {
    const code = "#include <vector>\n" + "// comment\n".repeat(300) + "for (int i=2; i<=n; ++i) check(i);";
    const history = [
      { role: "user" as const, content: code },
      { role: "assistant" as const, content: "You need to skip the root." },
    ];
    mockReply("The loop already starts at 2.");
    await streamSancaraReply("give me teh error in thius", "debug", vi.fn(), { history });
    const [prompt, , , options] = provider.mock.calls[0];
    expect(prompt).toContain("quote the exact expression");
    expect(prompt).not.toMatch(/latest|cite|verify|web search|sources/i);
    expect(prompt).toContain("suggested change is not already present");
    expect(prompt).toContain("for (int i=2;");
    expect(options?.assistant).toMatchObject({ history, expected_count: null });
  });

  it("completes an unanswered approach request when the requested code arrives", async () => {
    const history = [
      { role: "user" as const, content: "Help me debug this code. Give me two DFS approaches." },
      { role: "assistant" as const, content: "Please send your code." },
    ];
    const code = "def walk(u):\n    print(u)\n    for v in children[u]: walk(v)";
    mockReply("The tree traversal works.\n\n1. Recursive DFS.\n2. Explicit stack.");
    await streamSancaraReply(code, "debug", vi.fn(), { history });
    expect(provider.mock.calls[0][3]?.assistant).toMatchObject({ expected_count: 2 });
    mockReply("The tree traversal works.");
    await streamSancaraReply(code + "\nOnly check correctness.", "debug", vi.fn(), { history });
    expect(provider.mock.calls[1][3]?.assistant).toMatchObject({ expected_count: null });
    mockReply("The tree traversal works.");
    await streamSancaraReply(code, "debug", vi.fn(), { history: [history[0], {
      role: "assistant", content: "1. Recursion.\n2. Explicit stack.\nPlease send your code.",
    }] });
    expect(provider.mock.calls[2][3]?.assistant).toMatchObject({ expected_count: null });
  });

  it("marks shortened code and preserves its final failing example within the API limit", async () => {
    const content = "def test():\n" + "    pass\n".repeat(850) + "assert test() == 2";
    mockReply("The function returns None.");
    await streamSancaraReply("Why?", "debug", vi.fn(), { history: [{ role: "user", content }] });
    const turn = provider.mock.calls[0][3]?.assistant as { history: { content: string }[] };
    expect(turn.history[0].content).toHaveLength(6000);
    expect(turn.history[0].content).toMatch(/^def test[\s\S]+middle omitted[\s\S]+assert test\(\) == 2$/);
  });

  it("recognizes explicit counts without forcing a list on approximate, conflicting, or custom-format requests", () => {
    expect(requestedListCount(originalRequest)).toBe(10);
    expect(requestedListCount("My DFS fails on a long chain. Give me 3 fixes.")).toBe(3);
    expect(requestedListCount("My DFS fails on a long chain. Give me 3 tips.")).toBe(3);
    expect(requestedListCount("List two common DFS mistakes.")).toBe(2);
    expect(requestedListCount("Give me 10 advanced DFS rerooting questions with solutions.")).toBe(10);
    expect(requestedListCount("Give me up to 10 practice questions.")).toBeNull();
    expect(requestedListCount("List 3 or 4 interview questions.")).toBeNull();
    expect(requestedListCount("Give me ten questions as JSON.")).toBeNull();
    expect(requestedListCount("Give me 10 interview questions, one question at a time.")).toBeNull();
    expect(requestedListCount("Give me 3 questions and 2 sample answers.")).toBeNull();
    expect(requestedListCount("Explain question 5.")).toBeNull();
  });

  it("rejects missing, repeated, misnumbered, and extra items", () => {
    expect(normalizeCountedReply("1. One\n2. Two\n\n**Sources:**\n1. https://example.com", 3)).toBeNull();
    expect(normalizeCountedReply("1. One\n2. One", 2)).toBeNull();
    expect(normalizeCountedReply("1. One\n3. Two", 2)).toBeNull();
    expect(normalizeCountedReply("1. One\n2. Two", 1)).toBeNull();
  });

  it("removes leading legacy labels and preserves requested SVG code", () => {
    const reply = "**Edit**\nsvg\n**svgComparison**\n\n- Render an SVG.\n\n~~~svg\n<svg></svg>\n~~~\n- Test the icon.";
    expect(normalizeCountedReply(reply, 2)).toBe("1. Render an SVG.\n\n~~~svg\n<svg></svg>\n~~~\n2. Test the icon.");
    expect(normalizeCountedReply("- **Question 1:** How?\n- **Question 2:** Why?", 2)).toBe("1. How?\n2. Why?");
  });

  it("renders and copies the ten generated questions from the model", async () => {
    mockReply("**Edit**\nsvgComparison\n\n" + generatedQuestions);
    await import("@/components/chat/ReplyMarkdown");
    const user = userEvent.setup();
    render(<ChatInterface owner={null} sessionId={null} onEngage={vi.fn()} onNewSessionStarted={vi.fn()} onMessagesChange={vi.fn()} />);
    await user.click(screen.getByRole("textbox", { name: "Message Sancara" }));
    await user.paste(originalRequest);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    const answer = screen.getByRole("article", { name: "Sancara" });
    const list = await within(answer).findByRole("list", {}, { timeout: 4000 });
    expect(within(list).getAllByRole("listitem")).toHaveLength(10);
    expect(list).toHaveTextContent("How would you handle case 10?");
    await user.click(within(answer).getByRole("button", { name: "Copy reply" }));
    const copied = await navigator.clipboard.readText();
    expect(copied.match(/^\d+\. /gm)).toHaveLength(10);
    expect(copied).not.toMatch(/svg|comparison|edit and resend/i);
    expect(provider.mock.calls[0][3]?.assistant).toMatchObject({ message: originalRequest, expected_count: 10 });
  }, 15_000);

  it("passes a sourced follow-up and its real chat history to the model", async () => {
    await import("@/components/chat/ReplyMarkdown");
    const firstRequest = "I want to understand interval scheduling.";
    const firstReply = "Start by comparing the finishing times of overlapping intervals.";
    mockReply(firstReply);
    mockReply("Try the [Movie Festival problem](https://cses.fi/problemset/task/1629/).");
    const user = userEvent.setup();
    render(<ChatInterface owner={null} sessionId={null} onEngage={vi.fn()} onNewSessionStarted={vi.fn()} onMessagesChange={vi.fn()} />);
    async function send(text: string) {
      await user.click(screen.getByRole("textbox", { name: "Message Sancara" }));
      await user.paste(text);
      await user.click(screen.getByRole("button", { name: "Send message" }));
    }

    await send(firstRequest);
    expect(await screen.findByText(firstReply)).toBeInTheDocument();
    await send(sourcedFollowUp);
    const practice = screen.getAllByRole("article", { name: "Sancara" })[1];
    expect(await within(practice).findByRole("link", { name: "Movie Festival problem" }, { timeout: 4000 })).toBeInTheDocument();
    expect(provider.mock.calls[1][3]?.assistant).toMatchObject({ message: sourcedFollowUp, history: [
      { role: "user", content: firstRequest },
      { role: "assistant", content: firstReply },
    ] });
  }, 15_000);

  it("forwards a disfluent multi-part voice request without inserting a topic or a prewritten answer", async () => {
    const question = "Uh give me some questions on DSS, re-rooting DP. Then what do they mean by salting in the syllabus? Can I roast a classmate?";
    const reply = "Rerooting practice: What changes in the sum of distances when you cross one edge?\n\nDid you mean sorting or password salting?";
    const onChunk = vi.fn();
    mockReply(reply);
    await streamSancaraReply(question, "session", onChunk, { voice: true });
    expect(provider.mock.calls[0][3]?.assistant).toMatchObject({ message: question, voice: true, expected_count: null, history: [] });
    expect(provider.mock.calls[0][0]).toContain("answer the other parts first");
    expect(onChunk).toHaveBeenCalledExactlyOnceWith(reply);
  });

  it("uses the latest explicit user topic for a follow-up after a topic change", async () => {
    mockReply("Practice explaining the difference between INNER JOIN and LEFT JOIN.");
    await streamSancaraReply(sourcedFollowUp, "session", vi.fn(), {
      history: [
        { role: "user", content: "First, teach me rerooting DP." },
        { role: "user", content: "I want to learn SQL joins." },
        { role: "assistant", content: "An inner join matches rows on both sides." },
      ],
    });
    expect(provider.mock.calls[0][0]).toContain("I want to learn SQL joins.");
    expect(provider.mock.calls[0][0]).not.toContain("Tree Distances II");
  });

  it("starts with the first question when the user asks for questions only", async () => {
    mockReply("Here are the prompts.\n\n1. Which pass computes sizes?\n2. What is the root answer?\n\n---\n**📚 Sources:**\n1. Example source");
    const onChunk = vi.fn();
    await streamSancaraReply("Give me two beginner rerooting questions. Questions only.", "session", onChunk);
    expect(onChunk).toHaveBeenCalledExactlyOnceWith("1. Which pass computes sizes?\n2. What is the root answer?");
  });

  it("forwards numbered follow-ups even when there was no hardcoded topic match", async () => {
    const priorAnswer = "1. Water pressure.\n2. Inclined planes.\n3. Oscillations.";
    mockReply("Start by writing the component of gravity parallel to the plane.");
    const history = [{ role: "assistant" as const, content: priorAnswer }];
    await streamSancaraReply("Give me a hint for question 2.", "session", vi.fn(), { history });
    expect(provider.mock.calls[0][3]?.assistant).toMatchObject({ history, expected_count: null });
  });

  it("preserves a draft offline and forwards preferences once the user sends", async () => {
    mockReply("Respuesta");
    const user = userEvent.setup();
    render(<ChatInterface owner={null} sessionId={null} onEngage={vi.fn()} onNewSessionStarted={vi.fn()} onMessagesChange={vi.fn()} />);
    const input = screen.getByRole("textbox", { name: "Message Sancara" });
    await user.type(input, "Explain recursion.");
    const online = vi.spyOn(navigator, "onLine", "get");
    try {
      online.mockReturnValue(false);
      act(() => { window.dispatchEvent(new Event("offline")); });
      expect(await screen.findByText(/Offline\./)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
      expect(input).toHaveValue("Explain recursion.");
      expect(provider).not.toHaveBeenCalled();
      online.mockReturnValue(true);
      act(() => { window.dispatchEvent(new Event("online")); });
      await user.click(screen.getByRole("button", { name: "Customize responses" }));
      await user.selectOptions(screen.getByLabelText("Reply & speech language"), "es-ES");
      await user.selectOptions(screen.getByLabelText("Written answers"), "bullets");
      await user.click(screen.getByRole("button", { name: "Done" }));
      await user.click(screen.getByRole("button", { name: "Send message" }));
      expect(provider.mock.calls[0][3]?.assistant).toMatchObject({ message: "Explain recursion.", language: "Spanish", format: "Bullet points" });
      expect(provider.mock.calls[0][0]).toContain("Write in Spanish");
    } finally {
      online.mockRestore();
    }
  }, 15000);

  it("isolates context and cancellation across concurrent chats", async () => {
    const controllers = Array.from({ length: 40 }, () => new AbortController());
    provider.mockImplementation(async (_query, id, onChunk, options) => {
      await Promise.resolve();
      options?.signal?.throwIfAborted();
      const turn = options?.assistant as { history: { content: string }[] };
      onChunk(id + " " + turn.history[0].content);
    });
    const requests = controllers.map(async (controller, index) => {
      let result = "";
      await streamSancaraReply("Continue.", "chat-" + index, (chunk) => { result += chunk; }, {
        history: [{ role: "user", content: "topic-" + index }],
        signal: controller.signal,
      });
      return result;
    });
    controllers[3].abort();
    const results = await Promise.allSettled(requests);
    results.forEach((result, index) => {
      if (index === 3) expect(result.status).toBe("rejected");
      else expect(result).toEqual({ status: "fulfilled", value: "chat-" + index + " topic-" + index });
    });
  });

  it("holds back an incomplete provider list and publishes only a validated repair", async () => {
    mockReply("1. Pick an example.\n", "2. Explain your process.");
    mockReply("- Pick an example.\n- Explain your process.\n- Review what you learned.");
    const onChunk = vi.fn();
    await streamSancaraReply(coachingRequest, "interview", onChunk, { voice: true });
    expect(provider).toHaveBeenCalledTimes(2);
    expect(provider.mock.calls[1][1]).toMatch(/^interview-format-repair-/);
    expect(provider.mock.calls[1][3]?.assistant).toMatchObject({ message: coachingRequest, expected_count: 3, draft: "1. Pick an example.\n2. Explain your process." });
    expect(onChunk).toHaveBeenCalledExactlyOnceWith("1. Pick an example.\n2. Explain your process.\n3. Review what you learned.");
  });

  it("reports a failed repair without showing or speaking partial content", async () => {
    mockReply("1. One.\n2. Two.");
    mockReply("1. One.\n2. Two.");
    const onChunk = vi.fn();
    await expect(streamSancaraReply(coachingRequest, "interview", onChunk)).rejects.toBeInstanceOf(AnswerFormatError);
    expect(onChunk).not.toHaveBeenCalled();
  });

  it("honors a one-sentence request across chunks and preserves multi-part instructions", async () => {
    const first = "बाइनरी सर्च हर चरण में खोज क्षेत्र को आधा कर देता है।";
    mockReply(first.slice(0, 14), first.slice(14) + " More details.\n\n---\n**Sources:**\n[Link](https://example.com)");
    const output = vi.fn();
    await streamSancaraReply("Explain binary search in exactly one sentence.", "short", output);
    expect(output).toHaveBeenCalledExactlyOnceWith(first);
    mockReply("A sentence about sorting. ", "Another about searching.");
    await streamSancaraReply("Explain sorting in one sentence, then explain searching.", "multiple", output);
    expect(output).toHaveBeenLastCalledWith("Another about searching.");
  });

  it("keeps ordinary replies streaming and honors cancellation before any response", async () => {
    mockReply("Two passes.", " The first computes subtree state.");
    const onChunk = vi.fn();
    await streamSancaraReply("How does rerooting work?", "session", onChunk);
    expect(onChunk.mock.calls).toEqual([["Two passes."], [" The first computes subtree state."]]);
    await expect(streamSancaraReply(originalRequest, "session", onChunk, { signal: AbortSignal.abort() }))
      .rejects.toHaveProperty("name", "AbortError");
    expect(provider).toHaveBeenCalledTimes(1);
  });
});

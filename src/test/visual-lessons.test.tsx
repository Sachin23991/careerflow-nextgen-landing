import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import VisualLesson from "@/components/chat/VisualLesson";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { lessonFromAnswer, localLesson, rootTree, treeLesson, visualRequest } from "@/services/visualLesson";
import { streamBotResponse } from "@/services/counselorService";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("visual teaching", () => {
  it("computes the reroot transition and graph distances for a supplied tree", () => {
    const lesson = treeLesson("Visualize DFS rerooting [[1,2],[1,3],[2,4],[2,5]]")!;
    expect(lesson.example).toBe(false);
    expect(rootTree(lesson.edges, "1")?.sum).toBe(6);
    render(<VisualLesson lesson={lesson} />);
    fireEvent.click(screen.getByRole("button", { name: "Root at 2, distance 1" }));
    expect(screen.getByText("Root 2 · Sum of distances 5")).toBeInTheDocument();
    expect(screen.getByText(/6 − 3 \+ 2 = 5/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Check distances for every root"));
    const table = screen.getByRole("table", { name: "Distances in edges from each root" });
    const active = table.querySelectorAll("tr[data-active] td");
    expect(Array.from(active, (cell) => cell.textContent)).toEqual(["1", "0", "2", "1", "1", "5"]);
    fireEvent.click(screen.getByRole("button", { name: "Select root 3" }));
    expect(screen.getByText("Root 3 · Sum of distances 9")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset root" }));
    expect(screen.getByText("Root 1 · Sum of distances 6")).toBeInTheDocument();
  });

  it("avoids a misleading example for cycles, oversized or nonvisual inputs", () => {
    expect(treeLesson("Tree rerooting [[1,2],[2,3],[3,1]]")).toBeUndefined();
    expect(treeLesson("Tree rerooting [[1,2],[2,1],[3,4]]")).toBeUndefined();
    expect(treeLesson("Tree rerooting [[1,2,3]]")).toBeUndefined();
    expect(treeLesson("Give me 10 DFS rerooting questions")).toBeUndefined();
    expect(visualRequest("Teach me recursion without a diagram")).toBe(false);
    expect(lessonFromAnswer("~~~js\n| a | b |\n|---|---|\n|A|2|\n|B|3|\n~~~")).toBeUndefined();
  });

  it("charts supplied values locally without inventing numbers or combining units", () => {
    const chart = localLesson("Visualize: Design=12, Research=8, Testing=5");
    expect(chart?.kind).toBe("chart");
    expect(localLesson("Visualize: A=7%, B=8")).toBeUndefined();
    render(<VisualLesson lesson={chart!} />);
    fireEvent.click(screen.getByRole("button", { name: /Testing/ }));
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "3");
  });

  it("renders a walkthrough through the chat entry point and keeps the original table", async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
      new Response("|Stage|Change|\n|---|---|\n|Evaporation|Water becomes vapor.|\n|Condensation|Cloud droplets form.|"));
    vi.stubGlobal("fetch", fetch);
    render(<ChatInterface owner={null} sessionId={null} onEngage={vi.fn()} onNewSessionStarted={vi.fn()} onMessagesChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Visualize" }));
    const input = screen.getByRole("textbox", { name: "Message Sancara" });
    fireEvent.change(input, { target: { value: "Teach me visually about the water cycle." } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    const next = await screen.findByRole("button", { name: "Next step" }, { timeout: 8000 });
    expect(JSON.parse(fetch.mock.calls[0][1].body as string).assistant.visual).toBe(true);
    fireEvent.click(next);
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "2");
    const table = await screen.findByText("View table", {}, { timeout: 6000 });
    fireEvent.click(table);
    expect(await screen.findByRole("table")).toHaveTextContent("Cloud droplets form.");
  }, 12000);

  it("rejects a legacy Space failure even when split across HTTP chunks", async () => {
    vi.stubGlobal("fetch", async () => new Response(new ReadableStream({
      start(controller) {
        const encoder = new TextEncoder();
        controller.enqueue(encoder.encode("An error occurred"));
        controller.enqueue(encoder.encode(" during streaming."));
        controller.close();
      },
    })));
    const output = vi.fn();
    await expect(streamBotResponse("Explain waves", "chat", output)).rejects.toThrow("model failed");
    expect(output).not.toHaveBeenCalled();
  });
});

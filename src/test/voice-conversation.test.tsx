import { act, renderHook, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BrowserSpeechRecognition } from "@/components/chat/browserSpeech";
import { useTeacherSession } from "@/components/chat/useTeacherSession";

const microphones: FakeRecognition[] = [];
const replies: FakeUtterance[] = [];

class FakeRecognition implements BrowserSpeechRecognition {
  continuous = false;
  interimResults = false;
  lang = "";
  onstart: BrowserSpeechRecognition["onstart"] = null;
  onend: BrowserSpeechRecognition["onend"] = null;
  onspeechstart: BrowserSpeechRecognition["onspeechstart"] = null;
  onspeechend: BrowserSpeechRecognition["onspeechend"] = null;
  onresult: BrowserSpeechRecognition["onresult"] = null;
  onerror: BrowserSpeechRecognition["onerror"] = null;
  alive = false;

  constructor() { microphones.push(this); }
  start() { this.alive = true; this.onstart?.(); }
  stop() { this.alive = false; this.onend?.(); }
  abort() { this.stop(); }
}

class FakeUtterance {
  lang = "";
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly text: string) {}
}

function speak(text: string) {
  microphones[microphones.length - 1]?.onresult?.({ results: [{ isFinal: true, 0: { transcript: text } }] });
}

beforeEach(() => {
  vi.useFakeTimers();
  microphones.length = 0;
  replies.length = 0;
  vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("SpeechRecognition", FakeRecognition);
  vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
  vi.stubGlobal("speechSynthesis", {
    speak: (utterance: FakeUtterance) => replies.push(utterance),
    cancel: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("hands-free voice conversation", () => {
  it("sends the whole utterance once, speaks streamed chunks, and listens for the next turn", async () => {
    const send = vi.fn(async (_text, _signal, onReply) => {
      onReply("Start with one example.");
      onReply(" Keep it specific.");
    });
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(send));
    expect(result.current.phase).toBe("listening");

    act(() => speak("How should I start?"));
    await act(async () => vi.advanceTimersByTimeAsync(2400));
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toBe("How should I start?");
    expect(replies[0].text).toBe("Start with one example.");
    expect(microphones[0].alive).toBe(false);
    expect(result.current.phase).toBe("speaking");
    expect(result.current.transcript).toBe("");

    act(() => replies[0].onend?.());
    expect(replies[1].text).toBe("Keep it specific.");
    act(() => replies[1].onend?.());
    expect(result.current.phase).toBe("listening");
    expect(microphones[microphones.length - 1]?.alive).toBe(true);
  });

  it("mutes speech immediately without aborting the reply or replaying it on unmute", async () => {
    let finishReply: (() => void) | undefined;
    const send = vi.fn(async (_text, _signal, onReply) => {
      onReply("This sentence starts playing.");
      await new Promise<void>((resolve) => { finishReply = resolve; });
      onReply("This arrives after mute.");
    });
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(send));
    act(() => speak("Tell me about DFS."));
    await act(async () => vi.advanceTimersByTimeAsync(2400));
    const firstMicrophone = microphones[0];
    expect(result.current.phase).toBe("speaking");

    act(() => result.current.toggleMute());
    expect(result.current.muted).toBe(true);
    expect(speechSynthesis.cancel).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][1].aborted).toBe(false);
    expect(result.current.phase).toBe("thinking");
    expect(firstMicrophone.alive).toBe(false);

    act(() => result.current.toggleMute());
    await act(async () => finishReply?.());
    expect(result.current.muted).toBe(false);
    expect(replies).toHaveLength(1);
    expect(result.current.phase).toBe("listening");
  });

  it("keeps an explicitly paused microphone off through reply completion", async () => {
    const send = vi.fn(async (_text, _signal, onReply) => {
      onReply("Try a small tree.");
    });
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(send));
    act(() => speak("What should I try?"));
    await act(async () => vi.advanceTimersByTimeAsync(2400));
    act(() => result.current.setMicPaused(true));
    expect(result.current.phase).toBe("speaking");

    act(() => replies[0].onend?.());
    expect(result.current.phase).toBe("paused");
    expect(microphones.every((mic) => !mic.alive)).toBe(true);
    act(() => result.current.setMicPaused(false));
    expect(result.current.phase).toBe("listening");
    expect(microphones[microphones.length - 1]?.alive).toBe(true);
  });

  it("pauses a captured draft without sending it", async () => {
    const send = vi.fn(async () => {});
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(send));
    act(() => speak("An unfinished thought"));
    expect(result.current.transcript).toBe("An unfinished thought");
    act(() => result.current.setMicPaused(true));
    await act(async () => vi.advanceTimersByTimeAsync(4000));
    expect(send).not.toHaveBeenCalled();
    expect(result.current.transcript).toBe("An unfinished thought");
    expect(result.current.phase).toBe("paused");
    act(() => result.current.setMicPaused(false));
    act(() => speak("with more detail"));
    await act(async () => vi.advanceTimersByTimeAsync(2400));
    expect(send).toHaveBeenCalledExactlyOnceWith("An unfinished thought with more detail", expect.any(AbortSignal), expect.any(Function));
  });

  it("speaks the reply without reading list markers, code fences, or citations", async () => {
    const send = vi.fn(async (_text, _signal, onReply) => {
      onReply("1. Start with the subtree size.\n~~~text\nanswer = n\n~~~\n2. Trace one edge.\n**📚 Sources:**\n1. [Example](https://example.com)");
    });
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(send));
    act(() => speak("What is the method?"));
    await act(async () => vi.advanceTimersByTimeAsync(2400));
    act(() => replies[0].onend?.());
    act(() => replies[1].onend?.());
    expect(replies.map((reply) => reply.text)).toEqual(["Start with the subtree size.", "Trace one edge."]);
    expect(result.current.phase).toBe("listening");
  });

  it("aborts the current request on interruption and discards late speech", async () => {
    let lateReply: ((chunk: string) => void) | undefined;
    const send = vi.fn(async (_text: string, signal: AbortSignal, onReply: (chunk: string) => void) => {
      lateReply = onReply;
      onReply("The current response.");
      await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));
    });
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(send));
    act(() => speak("First question."));
    await act(async () => vi.advanceTimersByTimeAsync(2400));
    expect(result.current.phase).toBe("speaking");

    await act(async () => result.current.listen());
    act(() => lateReply?.("This reply is stale."));
    expect(send.mock.calls[0][1].aborted).toBe(true);
    expect(replies).toHaveLength(1);
    expect(result.current.phase).toBe("listening");

    act(() => result.current.end());
    expect(microphones.every((mic) => !mic.alive)).toBe(true);
    expect(result.current.phase).toBe("idle");
  });

  it("shows denied microphone access and can retry", () => {
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(vi.fn()));
    act(() => microphones[0].onerror?.({ error: "not-allowed" }));
    expect(result.current.phase).toBe("paused");
    expect(result.current.error).toMatch(/allow microphone/i);
    act(() => result.current.listen());
    expect(result.current.phase).toBe("listening");
  });

  it("waits through interim updates and a short pause in the same answer", async () => {
    const send = vi.fn(async () => {});
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(send));
    const mic = microphones[0];
    act(() => {
      mic.onspeechstart?.();
      mic.onresult?.({ results: [{ isFinal: false, 0: { transcript: "I led a team" } }] });
    });
    await act(async () => vi.advanceTimersByTimeAsync(4_000));
    expect(send).not.toHaveBeenCalled();

    act(() => {
      speak("I led a team");
      mic.onspeechend?.();
    });
    await act(async () => vi.advanceTimersByTimeAsync(1_650));
    act(() => mic.onspeechstart?.());
    await act(async () => vi.advanceTimersByTimeAsync(2_000));
    expect(send).not.toHaveBeenCalled();

    act(() => {
      mic.onresult?.({ results: [
        { isFinal: true, 0: { transcript: "I led a team" } },
        { isFinal: true, 0: { transcript: "to launch our new product" } },
      ] });
      mic.onspeechend?.();
    });
    await act(async () => vi.advanceTimersByTimeAsync(1_900));
    expect(send).toHaveBeenCalledExactlyOnceWith("I led a team to launch our new product", expect.any(AbortSignal), expect.any(Function));
  });

  it("retains words when the browser restarts recognition during a turn", async () => {
    const send = vi.fn(async () => {});
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(send));
    act(() => {
      speak("I got started");
      microphones[0].stop();
    });
    await act(async () => vi.advanceTimersByTimeAsync(300));
    expect(send).not.toHaveBeenCalled();
    act(() => {
      microphones[1].onspeechstart?.();
      speak("by asking for feedback");
      microphones[1].onspeechend?.();
    });
    await act(async () => vi.advanceTimersByTimeAsync(1_900));
    expect(send).toHaveBeenCalledExactlyOnceWith("I got started by asking for feedback", expect.any(AbortSignal), expect.any(Function));
  });

  it("waits for Send now and includes the browser's final correction", async () => {
    const send = vi.fn(async () => {});
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.setAutomatic(false));
    act(() => result.current.start(send));
    const mic = microphones[0];
    mic.stop = () => {
      setTimeout(() => {
        speak("I finished the project on Friday");
        mic.alive = false;
        mic.onend?.();
      }, 250);
    };
    act(() => speak("I finished the project"));
    await act(async () => vi.advanceTimersByTimeAsync(10_000));
    expect(send).not.toHaveBeenCalled();

    act(() => result.current.finish());
    expect(result.current.phase).toBe("finishing");
    expect(send).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTimeAsync(300));
    expect(send).toHaveBeenCalledExactlyOnceWith("I finished the project on Friday", expect.any(AbortSignal), expect.any(Function));
  });

  it("recovers when the browser never reports that the microphone started", async () => {
    vi.stubGlobal("SpeechRecognition", class extends FakeRecognition {
      start() { this.alive = true; }
    });
    const { result } = renderHook(useTeacherSession);
    act(() => result.current.start(vi.fn()));
    expect(result.current.phase).toBe("starting");
    await act(async () => vi.advanceTimersByTimeAsync(12_000));
    expect(result.current.phase).toBe("paused");
    expect(result.current.error).toMatch(/microphone did not start/i);
    expect(microphones[0].alive).toBe(false);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { Buffer } from "node:buffer";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useLiveVoice } from "../components/chat/useLiveVoice";
import { createLiveVoiceConversation } from "../services/liveVoiceConversation";
import { createVoiceSessionHandler } from "../../server/voice-session.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function voiceEvents() {
  return {
    phase: vi.fn(),
    caption: vi.fn(),
    entry: vi.fn(),
    blockAudio: vi.fn(),
    send: vi.fn(),
    askSancara: vi.fn(async (_query: string, _signal: AbortSignal) => "Linked practice problems"),
    fail: vi.fn(),
  };
}

function startReply(session: ReturnType<typeof createLiveVoiceConversation>, id: string, transcript: string) {
  session.receive({ type: "response.created", response: { id, status: "in_progress" } });
  session.receive({ type: "output_audio_buffer.started", response_id: id });
  session.receive({ type: "response.output_audio_transcript.delta", response_id: id, delta: transcript });
}

describe("WebRTC live voice turns", () => {
  it("stores user transcripts and stores a completed assistant reply after playout", () => {
    const events = voiceEvents();
    const session = createLiveVoiceConversation(events);
    session.receive({ type: "input_audio_buffer.speech_started", item_id: "question" });
    session.receive({ type: "input_audio_buffer.speech_stopped" });
    session.receive({ type: "conversation.item.input_audio_transcription.completed", item_id: "question", transcript: "Why use DFS?" });
    startReply(session, "answer", "Work through one edge.");
    session.receive({ type: "response.done", response: { id: "answer", status: "completed" } });
    expect(events.entry).toHaveBeenCalledTimes(1);
    expect(events.phase).toHaveBeenLastCalledWith("speaking");
    session.receive({ type: "output_audio_buffer.stopped", response_id: "answer" });
    expect(events.entry).toHaveBeenLastCalledWith(expect.objectContaining({ role: "assistant", content: "Work through one edge." }));
    expect(events.phase).toHaveBeenLastCalledWith("listening");
  });

  it("silences an interrupted reply immediately and ignores its unplayed transcript", () => {
    const events = voiceEvents();
    const session = createLiveVoiceConversation(events);
    startReply(session, "old", "This part was queued.");
    session.receive({ type: "input_audio_buffer.speech_started", item_id: "interruption" });
    expect(events.blockAudio).toHaveBeenLastCalledWith(true);
    session.receive({ type: "response.done", response: { id: "old", status: "cancelled" } });
    session.receive({ type: "output_audio_buffer.cleared", response_id: "old" });
    session.receive({ type: "output_audio_buffer.stopped", response_id: "old" });
    expect(events.entry).not.toHaveBeenCalled();
    expect(events.phase).toHaveBeenLastCalledWith("listening");
    session.receive({ type: "input_audio_buffer.speech_stopped" });
    startReply(session, "new", "Answering the latest request.");
    expect(events.blockAudio).toHaveBeenLastCalledWith(false);
  });

  it("cancels a reply that starts while the user is already speaking", () => {
    const events = voiceEvents();
    const session = createLiveVoiceConversation(events);
    session.receive({ type: "input_audio_buffer.speech_started", item_id: "question" });
    startReply(session, "overlap", "This should never play.");
    expect(events.send.mock.calls).toEqual([
      [{ type: "response.cancel", response_id: "overlap" }],
      [{ type: "output_audio_buffer.clear" }],
    ]);
    expect(events.blockAudio).toHaveBeenLastCalledWith(true);
  });

  function delegate(session: ReturnType<typeof createLiveVoiceConversation>) {
    session.receive({ type: "response.created", response: { id: "delegate", status: "in_progress" } });
    session.receive({ type: "response.done", response: { id: "delegate", status: "completed", output: [
      { type: "function_call", name: "ask_sancara", call_id: "lookup", arguments: JSON.stringify({ query: "DFS rerooting practice links" }) },
    ] } });
  }

  it("feeds a completed background answer back into the voice session", async () => {
    const events = voiceEvents();
    const session = createLiveVoiceConversation(events);
    delegate(session);
    expect(events.askSancara).toHaveBeenCalledWith("DFS rerooting practice links", expect.any(AbortSignal));
    await vi.waitFor(() => expect(events.send).toHaveBeenCalledTimes(2));
    expect(events.send.mock.calls).toEqual([
      [{ type: "conversation.item.create", item: { type: "function_call_output", call_id: "lookup", output: "Linked practice problems" } }],
      [{ type: "response.create" }],
    ]);
  });

  it("aborts an in-flight background task when interrupted", async () => {
    const events = voiceEvents();
    let complete: ((result: string) => void) | undefined;
    events.askSancara.mockImplementationOnce(() => new Promise((resolve) => { complete = resolve; }));
    const session = createLiveVoiceConversation(events);
    delegate(session);
    session.receive({ type: "input_audio_buffer.speech_started", item_id: "next" });
    expect(events.askSancara.mock.calls[0][1].aborted).toBe(true);
    complete?.("Late result");
    await Promise.resolve();
    expect(events.send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      item: expect.objectContaining({ output: expect.stringContaining("interrupted") }),
    }));
  });
});

function request(token?: string, body: object = {}) {
  return { method: "POST", headers: token ? { authorization: "Bearer " + token } : {}, body };
}

function fakeIdToken(projectId = "carrerflow-a73c1") {
  const claims = { sub: "verified-account", aud: projectId, iss: "https://securetoken.google.com/" + projectId };
  return "test-header." + Buffer.from(JSON.stringify(claims)).toString("base64url") + ".test-signature";
}

function runSession(handler: ReturnType<typeof createVoiceSessionHandler>, input: ReturnType<typeof request>) {
  return new Promise<{ status: number; body: Record<string, string>; headers: Record<string, string> }>((resolve) => {
    const headers: Record<string, string> = {};
    const response = {
      statusCode: 0,
      setHeader: (name: string, value: string) => { headers[name] = value; },
      end: (body: string) => resolve({ status: response.statusCode, body: JSON.parse(body), headers }),
    };
    void handler(input, response);
  });
}

describe("voice session credentials", () => {
  it("requires a signed-in account and reports a missing server key", async () => {
    const upstream = vi.fn();
    const handler = createVoiceSessionHandler({}, upstream);
    expect((await runSession(handler, request())).status).toBe(401);
    expect((await runSession(handler, request("firebase-id-token"))).status).toBe(503);
    expect(upstream).not.toHaveBeenCalled();
  });

  it("verifies Firebase before minting a short-lived, non-cacheable browser token", async () => {
    const upstream = vi.fn()
      .mockResolvedValueOnce(Response.json({ users: [{ localId: "verified-account" }] }))
      .mockResolvedValueOnce(Response.json({ value: "short-lived-browser-token", session: { id: "session" } }));
    const handler = createVoiceSessionHandler({ OPENAI_API_KEY: "server-only-key" }, upstream);
    const token = fakeIdToken();
    const response = await runSession(handler, request(token, { history: [{ role: "user", content: "Let's study DFS rerooting." }] }));
    expect(response).toEqual({
      status: 200,
      body: { token: "short-lived-browser-token" },
      headers: { "Cache-Control": "private, no-store", "Content-Type": "application/json; charset=utf-8" },
    });
    expect(upstream.mock.calls[0][0].hostname).toBe("identitytoolkit.googleapis.com");
    expect(JSON.parse(upstream.mock.calls[0][1].body)).toEqual({ idToken: token });
    expect(upstream.mock.calls[1][1].headers["OpenAI-Safety-Identifier"]).not.toContain("verified-account");
    const config = JSON.parse(upstream.mock.calls[1][1].body);
    expect(config.expires_after.seconds).toBe(60);
    expect(config.session.audio.input.turn_detection).toMatchObject({ type: "semantic_vad", interrupt_response: true });
    expect(config.session.instructions).toContain("Let's study DFS rerooting.");
  });

  it("does not mint a provider token for an invalid Firebase identity", async () => {
    const upstream = vi.fn().mockResolvedValue(Response.json({}, { status: 400 }));
    const handler = createVoiceSessionHandler({ OPENAI_API_KEY: "server-only-key" }, upstream);
    expect((await runSession(handler, request("invalid-token"))).status).toBe(401);
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("rejects a verified identity from a different Firebase project", async () => {
    const upstream = vi.fn().mockResolvedValue(Response.json({ users: [{ localId: "verified-account" }] }));
    const handler = createVoiceSessionHandler({ OPENAI_API_KEY: "server-only-key" }, upstream);
    expect((await runSession(handler, request(fakeIdToken("other-project")))).status).toBe(401);
    expect(upstream).toHaveBeenCalledTimes(1);
  });
});

describe("browser live voice transport", () => {
  it("uses ephemeral signaling, keeps the connection open when muted, and releases the microphone on exit", async () => {
    const track = { enabled: true, stop: vi.fn() };
    const microphone = { getTracks: () => [track], getAudioTracks: () => [track] };
    const getUserMedia = vi.fn(async () => microphone);
    const browser = Object.create(navigator);
    Object.defineProperty(browser, "mediaDevices", { value: { getUserMedia } });
    vi.stubGlobal("navigator", browser);
    const peers: MockPeer[] = [];
    class MockPeer {
      channel = { readyState: "connecting", onopen: undefined as (() => void) | undefined };
      addTrack = vi.fn();
      close = vi.fn();
      createOffer = vi.fn(async () => ({ type: "offer", sdp: "v=0\r\n" }));
      setLocalDescription = vi.fn();
      setRemoteDescription = vi.fn(async (_answer) => {
        this.channel.readyState = "open";
        this.channel.onopen?.();
      });
      constructor() { peers.push(this); }
      createDataChannel() { return this.channel; }
    }
    vi.stubGlobal("RTCPeerConnection", MockPeer);
    const http = vi.fn().mockResolvedValueOnce(Response.json({ token: "ephemeral" }))
      .mockResolvedValueOnce(new Response("v=0\r\n"));
    vi.stubGlobal("fetch", http);
    const { result, unmount } = renderHook(() => useLiveVoice({
      speaker: { current: document.createElement("audio") },
      getToken: async () => "firebase-token",
      getHistory: () => [{ role: "user", content: "Let's learn DFS." }],
      onEntry: vi.fn(),
      askSancara: vi.fn(),
    }));
    act(() => result.current.start());
    await waitFor(() => expect(result.current.phase).toBe("listening"));
    const activePeer = peers[0];
    expect(getUserMedia).toHaveBeenCalledWith({ audio: expect.objectContaining({ echoCancellation: true, noiseSuppression: true }) });
    expect(http.mock.calls[0][0]).toBe("/api/voice-session");
    expect(JSON.parse(http.mock.calls[0][1].body).history[0].content).toBe("Let's learn DFS.");
    expect(http.mock.calls[1][1].headers.Authorization).toBe("Bearer ephemeral");
    expect(activePeer?.setRemoteDescription).toHaveBeenCalledWith({ type: "answer", sdp: "v=0\r\n" });
    act(() => result.current.toggleMic());
    expect(track.enabled).toBe(false);
    expect(activePeer?.close).not.toHaveBeenCalled();
    unmount();
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(activePeer?.close).toHaveBeenCalledTimes(1);
  });
});

import type { Message } from "../types/chat";

export type LiveVoicePhase = "connecting" | "listening" | "thinking" | "speaking" | "reconnecting" | "error";
export type VoiceEntry = Pick<Message, "role" | "content" | "timestamp">;
export type LiveVoiceMode = "automatic" | "push-to-talk";
export type PushToTalkState = "idle" | "opening" | "recording" | "draining" | "committing";
export type VoiceTiming = "end-of-turn-to-playout" | "interruption-to-local-mute" | "tool" | "reply-timeout";

interface RealtimeEvent {
  type: string;
  item_id?: string;
  response_id?: string;
  transcript?: string;
  delta?: string;
  response?: {
    id: string;
    status: string;
    output?: { type: string; name?: string; call_id?: string; arguments?: string }[];
  };
}

interface VoiceEvents {
  phase: (phase: LiveVoicePhase) => void;
  caption: (role: Message["role"], text: string) => void;
  entry: (entry: VoiceEntry) => void;
  blockAudio: (blocked: boolean) => void;
  send: (event: { type: string; [key: string]: unknown }) => void;
  askSancara: (query: string, signal: AbortSignal) => Promise<string>;
  fail: (message: string) => void;
  pushToTalk: (state: PushToTalkState) => void;
  timing: (name: VoiceTiming, ms: number) => void;
}

interface VoiceReply {
  transcript: string;
  timestamp: Date;
  completed: boolean;
}

export function createLiveVoiceConversation(events: VoiceEvents, mode: LiveVoiceMode = "automatic") {
  const answers = new Map<string, VoiceReply>();
  const transcripts = new Map<string, { text: string; timestamp: Date }>();
  const tools = new Map<string, AbortController>();
  let activeResponse: string | undefined;
  let playing: string | undefined;
  let userSpeaking = false;
  let closed = false;
  let needsToolReply = false;
  let turnEndedAt: number | undefined;
  let currentUserItem: string | undefined;
  let manual: PushToTalkState = "idle";
  let clearsPending = 0;
  let recordingAt = 0;
  let manualTimer: ReturnType<typeof setTimeout> | undefined;
  let responseTimer: ReturnType<typeof setTimeout> | undefined;

  function timing(name: VoiceTiming, start: number) {
    const end = performance.now();
    if (typeof performance.measure === "function") {
      performance.measure("sancara.live." + name, { start, end });
    }
    events.timing(name, end - start);
  }

  function waitForReply() {
    const started = turnEndedAt ?? performance.now();
    clearTimeout(responseTimer);
    events.phase("thinking");
    responseTimer = setTimeout(() => {
      timing("reply-timeout", started);
      events.fail("The voice reply is taking longer than expected. Keep talking or reconnect.");
    }, 12_000);
  }

  function setManual(state: PushToTalkState) {
    clearTimeout(manualTimer);
    manual = state;
    events.pushToTalk(state);
  }

  function answer(id: string) {
    let existing = answers.get(id);
    if (!existing) {
      existing = { transcript: "", timestamp: new Date(), completed: false };
      answers.set(id, existing);
    }
    return existing;
  }

  function output(callId: string, text: string) {
    events.send({
      type: "conversation.item.create",
      item: { type: "function_call_output", call_id: callId, output: text },
    });
  }

  function requestToolReply() {
    if (!closed && needsToolReply && !tools.size && !activeResponse && !playing && !userSpeaking) {
      needsToolReply = false;
      waitForReply();
      events.send({ type: "response.create" });
    }
  }

  async function runTool(callId: string, toolName: string | undefined, args: string | undefined) {
    if (tools.has(callId)) return;
    const controller = new AbortController();
    const started = performance.now();
    tools.set(callId, controller);
    let result = "The detailed answer was unavailable. Let the user know they can retry.";
    try {
      const query = args ? JSON.parse(args).query : null;
      if (toolName === "ask_sancara" && typeof query === "string" && query.trim() && query.length <= 2_000) {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]);
        const answer = await events.askSancara(query.trim(), signal);
        signal.throwIfAborted();
        if (answer.trim()) result = answer.slice(0, 8_000);
      }
    } catch {
      // The voice turn can still respond when the background service fails.
    }
    if (closed || controller.signal.aborted) return;
    timing("tool", started);
    tools.delete(callId);
    output(callId, result);
    needsToolReply = true;
    requestToolReply();
  }

  function cancelTools(sendResult: boolean) {
    for (const [id, controller] of tools) {
      controller.abort();
      if (sendResult) output(id, "The user interrupted this lookup. Follow the new request.");
    }
    tools.clear();
    needsToolReply = false;
  }

  function interrupt() {
    // The WebRTC server cancels generation and truncates unplayed audio on VAD interruptions.
    const started = performance.now();
    events.blockAudio(true);
    if (playing) timing("interruption-to-local-mute", started);
    clearTimeout(responseTimer);
    if (playing) answers.delete(playing);
    if (activeResponse) answers.delete(activeResponse);
    playing = undefined;
    events.caption("assistant", "");
    cancelTools(true);
  }

  function cancelManual() {
    if (manual === "idle" || manual === "committing") return;
    setManual("idle");
    userSpeaking = false;
    turnEndedAt = undefined;
    events.phase("listening");
  }

  function receive(event: RealtimeEvent) {
    if (closed) return;
    switch (event.type) {
      case "input_audio_buffer.speech_started":
        if (mode !== "automatic") break;
        userSpeaking = true;
        currentUserItem = event.item_id;
        turnEndedAt = undefined;
        interrupt();
        if (event.item_id) transcripts.set(event.item_id, { text: "", timestamp: new Date() });
        events.caption("user", "");
        events.phase("listening");
        break;
      case "input_audio_buffer.speech_stopped":
        if (mode !== "automatic") break;
        userSpeaking = false;
        turnEndedAt = performance.now();
        waitForReply();
        break;
      case "input_audio_buffer.cleared":
        if (mode !== "push-to-talk" || !clearsPending) break;
        clearsPending--;
        if (!clearsPending && manual === "opening") {
          recordingAt = performance.now();
          setManual("recording");
        }
        break;
      case "input_audio_buffer.committed":
        if (manual === "committing") {
          currentUserItem = event.item_id;
          setManual("idle");
          waitForReply();
          events.send({ type: "response.create" });
        }
        break;
      case "conversation.item.input_audio_transcription.delta":
      case "conversation.item.input_audio_transcription.completed": {
        if (!event.item_id) break;
        const transcript = transcripts.get(event.item_id) ?? { text: "", timestamp: new Date() };
        if (event.type.endsWith(".delta")) {
          transcript.text += event.delta ?? "";
          transcripts.set(event.item_id, transcript);
          if (currentUserItem === event.item_id) events.caption("user", transcript.text);
        } else {
          const content = (event.transcript ?? transcript.text).trim();
          if (content) events.entry({ role: "user", content, timestamp: transcript.timestamp });
          transcripts.delete(event.item_id);
          if (currentUserItem === event.item_id) events.caption("user", content);
        }
        break;
      }
      case "conversation.item.input_audio_transcription.failed":
        if (event.item_id) {
          transcripts.delete(event.item_id);
          if (currentUserItem === event.item_id) events.caption("user", "Transcript unavailable for this turn.");
        }
        break;
      case "response.created":
        if (event.response) {
          activeResponse = event.response.id;
          if (userSpeaking && mode === "push-to-talk") {
            events.send({ type: "response.cancel", response_id: activeResponse });
          } else if (!userSpeaking) {
            answer(activeResponse);
          }
        }
        break;
      case "output_audio_buffer.started":
        if (event.response_id) {
          if (userSpeaking) {
            answers.delete(event.response_id);
            if (activeResponse === event.response_id) events.send({ type: "response.cancel", response_id: activeResponse });
            events.send({ type: "output_audio_buffer.clear" });
          } else if (answers.has(event.response_id)) {
            playing = event.response_id;
            events.blockAudio(false);
            clearTimeout(responseTimer);
            if (turnEndedAt !== undefined) {
              timing("end-of-turn-to-playout", turnEndedAt);
              turnEndedAt = undefined;
            }
            events.phase("speaking");
          }
        }
        break;
      case "response.output_audio_transcript.delta":
      case "response.output_audio_transcript.done": {
        const reply = event.response_id ? answers.get(event.response_id) : undefined;
        if (!reply) break;
        reply.transcript = event.transcript ?? (reply.transcript + (event.delta ?? ""));
        if (!userSpeaking) events.caption("assistant", reply.transcript);
        break;
      }
      case "response.done": {
        const response = event.response;
        if (!response) break;
        const wasActive = activeResponse === response.id;
        if (activeResponse === response.id) activeResponse = undefined;
        const reply = answers.get(response.id);
        if (!reply && !wasActive) break;
        if (response.status === "completed" && reply && !userSpeaking) {
          reply.completed = true;
          for (const item of response.output ?? []) {
            if (item.type === "function_call" && item.call_id) void runTool(item.call_id, item.name, item.arguments);
          }
          if (!reply.transcript) answers.delete(response.id);
        } else {
          answers.delete(response.id);
        }
        if (!userSpeaking && !playing && manual === "idle" && !answers.has(response.id)) {
          clearTimeout(responseTimer);
          if (response.status === "failed" || response.status === "incomplete") {
            events.fail("The voice reply was incomplete. Try asking again or reconnect.");
          }
          events.phase(tools.size ? "thinking" : "listening");
        }
        requestToolReply();
        break;
      }
      case "output_audio_buffer.stopped":
      case "output_audio_buffer.cleared": {
        if (!event.response_id) break;
        const reply = answers.get(event.response_id);
        const content = reply?.transcript.trim();
        if (event.type.endsWith(".stopped") && reply?.completed && content) {
          events.entry({ role: "assistant", content, timestamp: reply.timestamp });
        }
        answers.delete(event.response_id);
        if (playing === event.response_id) {
          playing = undefined;
          events.caption("assistant", event.type.endsWith(".stopped") && reply?.completed ? content ?? "" : "");
          if (!userSpeaking) events.phase(tools.size || activeResponse ? "thinking" : "listening");
        }
        requestToolReply();
        break;
      }
      case "error":
        if (manual === "committing") setManual("idle");
        events.fail("A live voice turn could not finish. You can keep talking or reconnect.");
        if (!playing && !userSpeaking) events.phase("listening");
        break;
    }
  }

  return {
    receive,
    startPushToTalk() {
      if (closed || mode !== "push-to-talk" || (manual !== "idle" && manual !== "draining")) return;
      const wasPlaying = Boolean(playing);
      userSpeaking = true;
      currentUserItem = undefined;
      turnEndedAt = undefined;
      interrupt();
      setManual("opening");
      events.caption("user", "");
      events.phase("listening");
      clearsPending++;
      events.send({ type: "input_audio_buffer.clear" });
      if (activeResponse) events.send({ type: "response.cancel", response_id: activeResponse });
      if (wasPlaying) events.send({ type: "output_audio_buffer.clear" });
      manualTimer = setTimeout(() => {
        cancelManual();
        events.fail("The microphone stream did not become ready. Try again or reconnect.");
      }, 4_000);
    },
    releasePushToTalk() {
      if (manual !== "recording" || performance.now() - recordingAt < 180) {
        if (manual === "opening" || manual === "recording") cancelManual();
        return;
      }
      turnEndedAt = performance.now();
      setManual("draining");
      // RTP and data-channel events travel independently. Allow the last audio packets to arrive.
      manualTimer = setTimeout(() => {
        userSpeaking = false;
        setManual("committing");
        events.phase("thinking");
        events.send({ type: "input_audio_buffer.commit" });
        manualTimer = setTimeout(() => {
          setManual("idle");
          events.phase("listening");
          events.fail("The voice turn was not received. Try again or reconnect.");
        }, 4_000);
      }, 80);
    },
    lostPushToTalkFocus() {
      if (manual === "opening" || manual === "recording") cancelManual();
    },
    cancelPushToTalk: cancelManual,
    end() {
      closed = true;
      clearTimeout(manualTimer);
      clearTimeout(responseTimer);
      cancelTools(false);
      answers.clear();
      transcripts.clear();
    },
  };
}

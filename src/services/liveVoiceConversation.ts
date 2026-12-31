import type { Message } from "../types/chat";

export type LiveVoicePhase = "connecting" | "listening" | "thinking" | "speaking" | "reconnecting" | "error";
export type VoiceEntry = Pick<Message, "role" | "content" | "timestamp">;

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
  send: (event: object) => void;
  askSancara: (query: string, signal: AbortSignal) => Promise<string>;
  fail: (message: string) => void;
}

interface VoiceReply {
  transcript: string;
  timestamp: Date;
  completed: boolean;
}

export function createLiveVoiceConversation(events: VoiceEvents) {
  const answers = new Map<string, VoiceReply>();
  const transcripts = new Map<string, { text: string; timestamp: Date }>();
  const tools = new Map<string, AbortController>();
  let activeResponse: string | undefined;
  let playing: string | undefined;
  let userSpeaking = false;
  let closed = false;
  let needsToolReply = false;
  let turnEndedAt: number | undefined;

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
      events.phase("thinking");
      events.send({ type: "response.create" });
    }
  }

  async function runTool(callId: string, toolName: string | undefined, args: string | undefined) {
    if (tools.has(callId)) return;
    const controller = new AbortController();
    tools.set(callId, controller);
    let result = "The detailed answer was unavailable. Let the user know they can retry.";
    try {
      const query = args ? JSON.parse(args).query : null;
      if (toolName === "ask_sancara" && typeof query === "string" && query.trim() && query.length <= 2_000) {
        const answer = await events.askSancara(query.trim(), controller.signal);
        if (answer.trim()) result = answer.slice(0, 8_000);
      }
    } catch {
      // The voice turn can still respond when the background service fails.
    }
    if (closed || controller.signal.aborted) return;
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
    events.blockAudio(true);
    if (playing) answers.delete(playing);
    if (activeResponse) answers.delete(activeResponse);
    playing = undefined;
    events.caption("assistant", "");
    cancelTools(true);
  }

  function receive(event: RealtimeEvent) {
    if (closed) return;
    switch (event.type) {
      case "input_audio_buffer.speech_started":
        userSpeaking = true;
        turnEndedAt = undefined;
        interrupt();
        if (event.item_id) transcripts.set(event.item_id, { text: "", timestamp: new Date() });
        events.caption("user", "");
        events.phase("listening");
        break;
      case "input_audio_buffer.speech_stopped":
        userSpeaking = false;
        turnEndedAt = performance.now();
        events.phase("thinking");
        break;
      case "conversation.item.input_audio_transcription.delta":
      case "conversation.item.input_audio_transcription.completed": {
        if (!event.item_id) break;
        const transcript = transcripts.get(event.item_id) ?? { text: "", timestamp: new Date() };
        if (event.type.endsWith(".delta")) {
          transcript.text += event.delta ?? "";
          transcripts.set(event.item_id, transcript);
          events.caption("user", transcript.text);
        } else {
          const content = (event.transcript ?? transcript.text).trim();
          if (content) events.entry({ role: "user", content, timestamp: transcript.timestamp });
          transcripts.delete(event.item_id);
          if (!userSpeaking) events.caption("user", "");
        }
        break;
      }
      case "response.created":
        if (event.response) {
          activeResponse = event.response.id;
          answer(activeResponse);
        }
        break;
      case "output_audio_buffer.started":
        if (event.response_id) {
          playing = event.response_id;
          events.blockAudio(userSpeaking);
          if (userSpeaking) {
            answers.delete(event.response_id);
            if (activeResponse === event.response_id) events.send({ type: "response.cancel", response_id: activeResponse });
            events.send({ type: "output_audio_buffer.clear" });
          } else {
            if (turnEndedAt !== undefined && typeof performance.measure === "function") {
              performance.measure("sancara.live.end-of-turn-to-playout", { start: turnEndedAt, end: performance.now() });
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
        if (activeResponse === response.id) activeResponse = undefined;
        const reply = answers.get(response.id);
        if (response.status === "completed" && reply) {
          reply.completed = true;
          for (const item of response.output ?? []) {
            if (item.type === "function_call" && item.call_id) void runTool(item.call_id, item.name, item.arguments);
          }
          if (!reply.transcript) answers.delete(response.id);
        } else {
          answers.delete(response.id);
        }
        if (!userSpeaking && !playing) events.phase(tools.size ? "thinking" : "listening");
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
          events.caption("assistant", "");
          if (!userSpeaking) events.phase(tools.size || activeResponse ? "thinking" : "listening");
        }
        requestToolReply();
        break;
      }
      case "error":
        events.fail("A live voice turn could not finish. You can keep talking or reconnect.");
        break;
    }
  }

  return {
    receive,
    end() {
      closed = true;
      cancelTools(false);
      answers.clear();
      transcripts.clear();
    },
  };
}

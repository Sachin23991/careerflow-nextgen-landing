import { useCallback, useEffect, useRef, useState } from "react";
import { createVoiceCapture, type CapturePhase } from "./speechCapture";
import { defaults } from "../../config/assistant-preferences.js";

type Phase = CapturePhase | "idle" | "thinking" | "speaking";
type SendTurn = (text: string, signal: AbortSignal, onReply: (chunk: string) => void) => Promise<void>;

const speechChunkLimit = 190;
const spokenReplyLimit = 420;

function speechBoundary(text: string) {
  for (const end of text.matchAll(/[.!?](?=\s|$)|\n/g)) {
    const index = end.index ?? 0;
    if (index >= speechChunkLimit) break;
    if (end[0] === "." && /^\s*\d+\.$/.test(text.slice(0, index + 1))) continue;
    if (end[0] === "." && /\b(?:mr|ms|mrs|dr|prof|vs|[a-z])\.$/i.test(text.slice(0, index + 1))) continue;
    return index + 1;
  }
  if (text.length <= speechChunkLimit) return 0;
  const space = text.lastIndexOf(" ", speechChunkLimit);
  return space >= 80 ? space + 1 : speechChunkLimit;
}

export function useTeacherSession(preferences = defaults) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [automatic, setAutomatic] = useState(true);
  const [muted, setMuted] = useState(false);
  const [micPaused, setMicrophonePaused] = useState(false);
  const automaticRef = useRef(true);
  const mutedRef = useRef(false);
  const session = useRef<{
    end: () => void;
    listen: () => void;
    finish: () => void;
    setAutomatic: (value: boolean) => void;
    muteReply: () => void;
    setMicPaused: (value: boolean) => void;
  } | null>(null);

  const end = useCallback(() => {
    session.current?.end();
    session.current = null;
    setPhase("idle");
    setTranscript("");
    setError("");
    setMicrophonePaused(false);
  }, []);

  useEffect(() => () => session.current?.end(), []);

  function toggleAutomatic(value: boolean) {
    automaticRef.current = value;
    setAutomatic(value);
    session.current?.setAutomatic(value);
  }

  function toggleMute() {
    const value = !mutedRef.current;
    mutedRef.current = value;
    setMuted(value);
    if (value) session.current?.muteReply();
  }

  function start(send: SendTurn) {
    end();
    if (!window.isSecureContext) {
      setError("Voice requires HTTPS or localhost. You can still type your message.");
      return;
    }

    const synth = window.speechSynthesis;
    const canSpeak = Boolean(synth) && typeof SpeechSynthesisUtterance !== "undefined";
    const language = preferences.language === "auto" ? navigator.language || "en-US" : preferences.language;
    let active = true;
    let controller: AbortController | null = null;
    let utterance: SpeechSynthesisUtterance | null = null;
    let playbackTimer: ReturnType<typeof setTimeout> | undefined;
    let pending = "";
    let queue: string[] = [];
    let playbackFailed = false;
    let microphonePaused = false;
    let pausedDraft = "";
    let skipSpeech = false;
    let spokenCharacters = 0;
    let codeFence = "";

    const capture = createVoiceCapture({
      phase: setPhase,
      transcript: setTranscript,
      error: setError,
      submit: (text) => void submit(text),
    }, automaticRef.current, language);

    function stopPlayback() {
      queue = [];
      pending = "";
      clearTimeout(playbackTimer);
      if (utterance) {
        utterance.onend = utterance.onerror = null;
        utterance = null;
        synth?.cancel();
      }
    }

    function interrupt() {
      controller?.abort();
      controller = null;
      stopPlayback();
    }

    function startListening() {
      if (microphonePaused) setPhase("paused");
      else {
        const draft = pausedDraft;
        pausedDraft = "";
        capture.start(draft);
      }
    }

    function speakNext() {
      if (!active || !canSpeak || utterance || !queue.length || playbackFailed) return;
      const current = new SpeechSynthesisUtterance(queue.shift()!);
      current.lang = language;
      current.rate = preferences.tone === "calm" ? .9 : preferences.tone === "lively" ? 1.12 : 1;
      utterance = current;
      setPhase("speaking");

      function settle(failed = false) {
        if (utterance !== current) return;
        clearTimeout(playbackTimer);
        utterance = null;
        if (failed) {
          playbackFailed = true;
          queue = [];
          synth.cancel();
          setError("Audio playback stopped. You can read the reply in the conversation.");
        }
        if (queue.length) speakNext();
        else if (controller) setPhase("thinking");
        else startListening();
      }

      current.onend = () => settle();
      current.onerror = () => settle(true);
      playbackTimer = setTimeout(() => settle(true), Math.max(15_000, current.text.length * 190));
      try {
        synth.speak(current);
      } catch {
        settle(true);
      }
    }

    function enqueue(text: string) {
      if (skipSpeech || !canSpeak || playbackFailed) return;
      const fence = text.trimStart().match(/^(\x60{3,}|~{3,})/)?.[1];
      if (fence) {
        if (!codeFence) codeFence = fence;
        else if (fence.startsWith(codeFence)) codeFence = "";
        return;
      }
      if (codeFence || /^\s*\|/.test(text)) return;
      const clean = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/https?:\/\/\S+/g, "").replace(/[*#_\x60~]/g, "").trim()
        .replace(/^(?:\d+[.)]|[-+•])(?:\s+|$)/, "");
      if (!clean) return;
      if (/^(?:[📚📖🔗]\s*)?(?:Sources|References|Further reading)\s*:?$/iu.test(clean)) {
        skipSpeech = true;
        return;
      }
      spokenCharacters += clean.length;
      if (spokenCharacters > spokenReplyLimit) skipSpeech = true;
      queue.push(skipSpeech ? "The rest is in the chat." : clean);
      speakNext();
    }

    function receive(chunk: string, finished = false) {
      if (skipSpeech) return;
      pending += chunk;
      let end = speechBoundary(pending);
      while (end > 0) {
        enqueue(pending.slice(0, end));
        pending = pending.slice(end);
        end = speechBoundary(pending);
      }
      if (finished) {
        enqueue(pending);
        pending = "";
      }
    }

    async function submit(text: string) {
      if (!active || controller) return;
      setTranscript("");
      setPhase("thinking");
      setError(canSpeak || mutedRef.current ? "" : "Spoken replies are unavailable in this browser. The reply will appear in chat.");
      playbackFailed = false;
      skipSpeech = mutedRef.current;
      spokenCharacters = 0;
      codeFence = "";
      const turn = new AbortController();
      controller = turn;
      try {
        await send(text, turn.signal, (chunk) => {
          if (controller === turn) receive(chunk);
        });
        if (controller === turn) receive("", true);
      } catch {
        if (controller === turn) setError("Sancara could not finish that reply. Please try again.");
      } finally {
        if (controller === turn) {
          pending = "";
          controller = null;
          if (!utterance) startListening();
        }
      }
    }

    session.current = {
      end() {
        active = false;
        capture.halt();
        interrupt();
      },
      listen() {
        capture.halt();
        interrupt();
        setError("");
        startListening();
      },
      muteReply() {
        const wasSpeaking = Boolean(utterance);
        skipSpeech = true;
        stopPlayback();
        if (controller) setPhase("thinking");
        else if (wasSpeaking) startListening();
      },
      setMicPaused(value) {
        microphonePaused = value;
        setMicrophonePaused(value);
        if (value) {
          pausedDraft = capture.pause();
          setTranscript(pausedDraft);
        } else {
          setError("");
        }
        if (!controller && !utterance) startListening();
      },
      finish: capture.finish,
      setAutomatic: capture.setAutomatic,
    };
    if (!canSpeak && !mutedRef.current) setError("Spoken replies are unavailable in this browser. Replies will appear in chat.");
    startListening();
  }

  return {
    start,
    end,
    listen: () => session.current?.listen(),
    finish: () => session.current?.finish(),
    setAutomatic: toggleAutomatic,
    toggleMute,
    setMicPaused: (value: boolean) => session.current?.setMicPaused(value),
    muted,
    micPaused,
    automatic,
    phase,
    transcript,
    error,
  };
}

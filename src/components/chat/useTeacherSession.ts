import { useCallback, useEffect, useRef, useState } from "react";
import { createVoiceCapture, type CapturePhase } from "./speechCapture";

type Phase = CapturePhase | "idle" | "thinking" | "speaking";
type SendTurn = (text: string, signal: AbortSignal, onReply: (chunk: string) => void) => Promise<void>;

const speechChunkLimit = 190;

function speechBoundary(text: string) {
  for (const end of text.matchAll(/[.!?](?=\s|$)|\n/g)) {
    const index = end.index ?? 0;
    if (index >= speechChunkLimit) break;
    if (end[0] === "." && /\b(?:mr|ms|mrs|dr|prof|vs|[a-z])\.$/i.test(text.slice(0, index + 1))) continue;
    return index + 1;
  }
  if (text.length <= speechChunkLimit) return 0;
  const space = text.lastIndexOf(" ", speechChunkLimit);
  return space >= 80 ? space + 1 : speechChunkLimit;
}

export function useTeacherSession() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [automatic, setAutomatic] = useState(true);
  const automaticRef = useRef(true);
  const session = useRef<{
    end: () => void;
    listen: () => void;
    finish: () => void;
    setAutomatic: (value: boolean) => void;
  } | null>(null);

  const end = useCallback(() => {
    session.current?.end();
    session.current = null;
    setPhase("idle");
    setTranscript("");
    setError("");
  }, []);

  useEffect(() => () => session.current?.end(), []);

  function toggleAutomatic(value: boolean) {
    automaticRef.current = value;
    setAutomatic(value);
    session.current?.setAutomatic(value);
  }

  function start(send: SendTurn) {
    end();
    if (!window.isSecureContext) {
      setError("Voice requires HTTPS or localhost. You can still type your message.");
      return;
    }

    const synth = window.speechSynthesis;
    const canSpeak = Boolean(synth) && typeof SpeechSynthesisUtterance !== "undefined";
    const language = navigator.language || "en-US";
    let active = true;
    let controller: AbortController | null = null;
    let utterance: SpeechSynthesisUtterance | null = null;
    let playbackTimer: ReturnType<typeof setTimeout> | undefined;
    let pending = "";
    let queue: string[] = [];
    let playbackFailed = false;

    const capture = createVoiceCapture({
      phase: setPhase,
      transcript: setTranscript,
      error: setError,
      submit: (text) => void submit(text),
    }, automaticRef.current);

    function interrupt() {
      controller?.abort();
      controller = null;
      queue = [];
      pending = "";
      clearTimeout(playbackTimer);
      if (utterance) {
        utterance.onend = utterance.onerror = null;
        utterance = null;
        synth?.cancel();
      }
    }

    function speakNext() {
      if (!active || !canSpeak || utterance || !queue.length || playbackFailed) return;
      const current = new SpeechSynthesisUtterance(queue.shift()!);
      current.lang = language;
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
        else capture.start();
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
      if (!canSpeak || playbackFailed) return;
      const clean = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*#_`~]/g, "").trim();
      if (!clean) return;
      queue.push(clean);
      speakNext();
    }

    function receive(chunk: string, finished = false) {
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
      setPhase("thinking");
      setError(canSpeak ? "" : "Spoken replies are unavailable in this browser. The reply will appear in chat.");
      playbackFailed = false;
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
          if (!utterance) capture.start();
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
        capture.start();
      },
      finish: capture.finish,
      setAutomatic: capture.setAutomatic,
    };
    if (!canSpeak) setError("Spoken replies are unavailable in this browser. Replies will appear in chat.");
    capture.start();
  }

  return {
    start,
    end,
    listen: () => session.current?.listen(),
    finish: () => session.current?.finish(),
    setAutomatic: toggleAutomatic,
    automatic,
    phase,
    transcript,
    error,
  };
}

import { createRecognition, microphoneError, type BrowserSpeechRecognition } from "./browserSpeech";

export type CapturePhase = "starting" | "listening" | "finishing" | "paused";

interface CaptureEvents {
  phase: (phase: CapturePhase) => void;
  transcript: (text: string) => void;
  error: (message: string) => void;
  submit: (text: string) => void;
}

const pauseBeforeSending = 1_800;
const pauseWithoutSpeechEvents = 2_200;
const finalResultTimeout = 750;
const startTimeout = 12_000;
const restartDelay = 180;

export function createVoiceCapture(events: CaptureEvents, automatic: boolean, language = "auto") {
  let microphone: BrowserSpeechRecognition | null = null;
  let enabled = false;
  let finishing = false;
  let speaking = false;
  let hadSpeechEvent = false;
  let previous = "";
  let latest = "";
  let restartCount = 0;
  let endpoint: ReturnType<typeof setTimeout> | undefined;
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let finalResult: ReturnType<typeof setTimeout> | undefined;

  const completeText = () => [previous, latest].filter(Boolean).join(" ");

  function detach(mic: BrowserSpeechRecognition) {
    mic.onstart = mic.onend = mic.onresult = mic.onerror = mic.onspeechstart = mic.onspeechend = null;
  }

  function halt() {
    enabled = false;
    finishing = false;
    clearTimeout(endpoint);
    clearTimeout(watchdog);
    clearTimeout(retry);
    clearTimeout(finalResult);
    const mic = microphone;
    microphone = null;
    if (mic) {
      detach(mic);
      mic.abort();
    }
  }

  function submit() {
    const text = completeText();
    halt();
    if (text) events.submit(text);
  }

  function finish() {
    if (!enabled || finishing || !completeText()) return;
    finishing = true;
    clearTimeout(endpoint);
    clearTimeout(retry);
    if (!microphone) {
      submit();
      return;
    }
    events.phase("finishing");
    finalResult = setTimeout(submit, finalResultTimeout);
    try {
      // stop() can deliver a corrected final result for the last few words.
      microphone.stop();
    } catch {
      submit();
    }
  }

  function schedule(delay: number) {
    clearTimeout(endpoint);
    if (enabled && automatic && !finishing && !speaking && completeText()) {
      endpoint = setTimeout(finish, delay);
    }
  }

  function fail(message: string) {
    // Keep a recognized draft visible. Retrying starts a fresh microphone turn.
    halt();
    events.error(message);
    events.phase("paused");
  }

  function connect(first = false) {
    if (!enabled || finishing || microphone) return;
    const mic = createRecognition(language);
    if (!mic) {
      fail(microphoneError());
      return;
    }
    microphone = mic;
    latest = "";
    hadSpeechEvent = false;
    speaking = false;
    let started = false;
    if (first) events.phase("starting");

    mic.onstart = () => {
      if (microphone !== mic || finishing) return;
      started = true;
      clearTimeout(watchdog);
      events.phase("listening");
    };

    mic.onspeechstart = () => {
      if (microphone !== mic || finishing) return;
      speaking = true;
      hadSpeechEvent = true;
      clearTimeout(endpoint);
    };

    mic.onspeechend = () => {
      if (microphone !== mic || finishing) return;
      speaking = false;
      hadSpeechEvent = true;
      schedule(pauseBeforeSending);
    };

    mic.onresult = ({ results }) => {
      if (microphone !== mic) return;
      const list = Array.from(results);
      latest = list.map((result) => result[0].transcript.trim()).filter(Boolean).join(" ");
      events.transcript(completeText());
      if (latest) restartCount = 0;
      if (finishing || speaking) return;
      if (hadSpeechEvent) schedule(pauseBeforeSending);
      else if (list.length && list.every((result) => result.isFinal)) schedule(pauseWithoutSpeechEvents);
      else clearTimeout(endpoint);
    };

    mic.onerror = ({ error }) => {
      if (microphone !== mic || error === "no-speech" || error === "aborted") return;
      if (finishing) submit();
      else fail(microphoneError(error));
    };

    mic.onend = () => {
      if (microphone !== mic) return;
      clearTimeout(watchdog);
      microphone = null;
      detach(mic);
      if (finishing) {
        submit();
        return;
      }
      const captured = Boolean(latest);
      previous = completeText();
      latest = "";
      speaking = false;
      if (captured) schedule(pauseBeforeSending);
      if (!started && ++restartCount >= 3) {
        fail(microphoneError());
        return;
      }
      retry = setTimeout(connect, restartDelay);
    };

    try {
      watchdog = setTimeout(() => {
        if (microphone === mic) fail("The browser microphone did not start. Retry or switch to text chat.");
      }, startTimeout);
      mic.start();
    } catch {
      fail(microphoneError());
    }
  }

  return {
    start(draft = "") {
      halt();
      previous = draft;
      latest = "";
      restartCount = 0;
      enabled = true;
      events.transcript(draft);
      connect(true);
    },
    halt,
    pause() {
      const draft = enabled ? completeText() : "";
      halt();
      return draft;
    },
    finish,
    setAutomatic(value: boolean) {
      automatic = value;
      if (!value) clearTimeout(endpoint);
      else schedule(pauseWithoutSpeechEvents);
    },
  };
}

import { useEffect, useRef, useState, type RefObject } from "react";
import { defaultLiveVoice } from "../../config/live-voice.js";
import {
  createLiveVoiceConversation, type LiveVoiceMode, type LiveVoicePhase,
  type PushToTalkState, type VoiceEntry, type VoiceTiming,
} from "../../services/liveVoiceConversation";
import type { Message } from "../../types/chat";

type AudioMeter = { node: AnalyserNode; source: MediaStreamAudioSourceNode; samples: Uint8Array<ArrayBuffer> };
type VoiceSettings = { mode: LiveVoiceMode; voice: string };
type LiveCall = {
  abort: AbortController;
  settings: VoiceSettings;
  microphone?: MediaStream;
  peer?: RTCPeerConnection;
  protocol?: ReturnType<typeof createLiveVoiceConversation>;
  audioContext?: AudioContext;
  input?: AudioMeter;
  output?: AudioMeter;
  blocked: boolean;
  canTalk: boolean;
  pushToTalk: PushToTalkState;
  reconnects: number;
  connectedAt?: number;
  timer?: ReturnType<typeof setTimeout>;
};

interface LiveVoiceOptions {
  preferences?: { language: string; tone: string };
  speaker: RefObject<HTMLAudioElement>;
  getToken: () => Promise<string>;
  getHistory: () => readonly Pick<Message, "role" | "content">[];
  onEntry: (entry: VoiceEntry) => void;
  askSancara: (query: string, signal: AbortSignal) => Promise<string>;
}

function meter(context: AudioContext | undefined, stream: MediaStream): AudioMeter | undefined {
  if (!context) return;
  const node = context.createAnalyser();
  node.fftSize = 256;
  const source = context.createMediaStreamSource(stream);
  source.connect(node);
  return { node, source, samples: new Uint8Array(node.fftSize) };
}

function closePeer(call: LiveCall) {
  clearTimeout(call.timer);
  const peer = call.peer;
  call.peer = undefined;
  call.protocol?.end();
  call.protocol = undefined;
  call.canTalk = false;
  call.pushToTalk = "idle";
  call.output?.source.disconnect();
  call.output = undefined;
  peer?.close();
}

async function clientSecret(options: LiveVoiceOptions, settings: VoiceSettings, signal: AbortSignal) {
  const idToken = await options.getToken();
  const response = await fetch("/api/voice-session", {
    method: "POST",
    headers: { Authorization: "Bearer " + idToken, "Content-Type": "application/json" },
    body: JSON.stringify({
      ...settings,
      preferences: options.preferences,
      history: options.getHistory().slice(-8).map(({ role, content }) => ({ role, content: content.slice(0, 1200) })),
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.token !== "string") {
    throw new Error(data?.error || "Live voice could not start on this server.");
  }
  return data.token;
}

export function useLiveVoice(options: LiveVoiceOptions) {
  const latest = useRef(options);
  latest.current = options;
  const callRef = useRef<LiveCall | null>(null);
  const [phase, setPhase] = useState<LiveVoicePhase | "ready">("ready");
  const [error, setError] = useState("");
  const [userCaption, setUserCaption] = useState("");
  const [assistantCaption, setAssistantCaption] = useState("");
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [pushToTalk, setPushToTalk] = useState<PushToTalkState>("idle");
  const [timings, setTimings] = useState<Partial<Record<VoiceTiming, { last: number; count: number }>>>({});
  const micMuteRef = useRef(false);
  const speakerMuteRef = useRef(false);

  function updateSpeaker(call = callRef.current) {
    const audio = latest.current.speaker.current;
    if (audio) audio.muted = speakerMuteRef.current || Boolean(call?.blocked);
  }

  function updateMicrophone(call: LiveCall) {
    const enabled = call.canTalk && !micMuteRef.current &&
      (call.settings.mode === "automatic" || call.pushToTalk === "recording");
    call.microphone?.getAudioTracks().forEach((track) => { track.enabled = enabled; });
  }

  useEffect(() => {
    const cancel = () => callRef.current?.protocol?.cancelPushToTalk();
    const cancelWhenHidden = () => { if (document.hidden) cancel(); };
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancelWhenHidden);
    return () => {
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancelWhenHidden);
    };
  }, []);

  useEffect(() => () => {
    const call = callRef.current;
    if (!call) return;
    callRef.current = null;
    call.abort.abort();
    closePeer(call);
    call.microphone?.getTracks().forEach((track) => track.stop());
    void call.audioContext?.close().catch(() => {});
  }, []);

  function end() {
    const call = callRef.current;
    callRef.current = null;
    if (call) {
      call.abort.abort();
      closePeer(call);
      call.microphone?.getTracks().forEach((track) => track.stop());
      void call.audioContext?.close().catch(() => {});
    }
    const audio = latest.current.speaker.current;
    if (audio) audio.srcObject = null;
    setPhase("ready");
    setUserCaption("");
    setAssistantCaption("");
    setPushToTalk("idle");
  }

  function fail(call: LiveCall, message: string) {
    if (callRef.current !== call) return;
    end();
    setError(message);
    setPhase("error");
  }

  function retry(call: LiveCall) {
    if (callRef.current !== call) return;
    if (call.connectedAt && Date.now() - call.connectedAt > 30_000) call.reconnects = 0;
    call.connectedAt = undefined;
    closePeer(call);
    updateMicrophone(call);
    call.blocked = true;
    updateSpeaker(call);
    if (call.reconnects >= 2) {
      fail(call, "Live voice disconnected. Start a new connection to continue.");
      return;
    }
    call.reconnects++;
    setUserCaption("");
    setAssistantCaption("");
    setPushToTalk("idle");
    setPhase("reconnecting");
    call.timer = setTimeout(() => void connect(call), 400 * call.reconnects);
  }

  async function connect(call: LiveCall) {
    const { signal } = call.abort;
    let attemptPeer: RTCPeerConnection | undefined;
    try {
      const tokenStarted = Date.now();
      let secret = await clientSecret(latest.current, call.settings, signal);
      signal.throwIfAborted();
      if (!call.microphone) {
        const microphone = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
        });
        if (signal.aborted) {
          microphone.getTracks().forEach((track) => track.stop());
          return;
        }
        call.microphone = microphone;
        for (const track of microphone.getAudioTracks()) {
          track.addEventListener?.("ended", () => fail(call, "The microphone disconnected. Check your audio input and reconnect."));
        }
        call.input = meter(call.audioContext, microphone);
      }
      updateMicrophone(call);
      if (Date.now() - tokenStarted > 45_000) secret = await clientSecret(latest.current, call.settings, signal);
      signal.throwIfAborted();

      const peer = new RTCPeerConnection();
      attemptPeer = peer;
      call.peer = peer;
      const current = () => !signal.aborted && call.peer === peer;
      const channel = peer.createDataChannel("oai-events");
      for (const track of call.microphone.getAudioTracks()) peer.addTrack(track, call.microphone);
      const protocol = createLiveVoiceConversation({
        phase: (next) => {
          if (next === "speaking") {
            setError((previous) => previous.includes("Start audio") ? previous : "");
          }
          setPhase(next);
        },
        caption: (role, text) => (role === "user" ? setUserCaption : setAssistantCaption)(text),
        entry: (entry) => latest.current.onEntry(entry),
        send: (event) => { if (current() && channel.readyState === "open") channel.send(JSON.stringify(event)); },
        blockAudio: (blocked) => {
          call.blocked = blocked;
          updateSpeaker(call);
        },
        askSancara: (query, toolSignal) => latest.current.askSancara(query, toolSignal),
        fail: (message) => setError((previous) => previous.includes("Start audio") ? previous : message),
        pushToTalk: (state) => {
          call.pushToTalk = state;
          updateMicrophone(call);
          setPushToTalk(state);
        },
        timing: (name, ms) => setTimings((current) => ({
          ...current, [name]: { last: ms, count: (current[name]?.count ?? 0) + 1 },
        })),
      }, call.settings.mode);
      call.protocol = protocol;
      call.timer = setTimeout(() => { if (current()) retry(call); }, 18_000);
      channel.onopen = () => {
        if (!current()) return;
        call.connectedAt = Date.now();
        call.canTalk = true;
        updateMicrophone(call);
        clearTimeout(call.timer);
        setError("");
        setPhase("listening");
      };
      channel.onmessage = (message) => {
        if (!current() || typeof message.data !== "string") return;
        let event;
        try {
          event = JSON.parse(message.data);
        } catch {
          return;
        }
        if (typeof event?.type === "string") protocol.receive(event);
      };
      channel.onclose = () => { if (current()) retry(call); };
      peer.onconnectionstatechange = () => {
        if (!current()) return;
        if (peer.connectionState === "failed") retry(call);
        if (peer.connectionState === "disconnected") {
          call.canTalk = false;
          protocol.cancelPushToTalk();
          updateMicrophone(call);
          clearTimeout(call.timer);
          setPhase("reconnecting");
          call.timer = setTimeout(() => {
            if (current() && peer.connectionState === "disconnected") retry(call);
          }, 3000);
        }
        if (peer.connectionState === "connected" && channel.readyState === "open") {
          call.canTalk = true;
          updateMicrophone(call);
          clearTimeout(call.timer);
          setPhase((previous) => previous === "reconnecting" ? "listening" : previous);
        }
      };
      peer.ontrack = ({ track, streams }) => {
        if (!current()) return;
        const stream = streams[0] ?? new MediaStream([track]);
        const audio = latest.current.speaker.current;
        if (!audio) return;
        call.output?.source.disconnect();
        audio.srcObject = stream;
        updateSpeaker(call);
        call.output = meter(call.audioContext, stream);
        void audio.play().catch(() => {
          if (current()) setError("Your browser blocked audio. Use Start audio to hear Sancara.");
        });
      };
      const offer = await peer.createOffer();
      if (!current()) return;
      await peer.setLocalDescription(offer);
      if (!current()) return;
      const response = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        headers: { Authorization: "Bearer " + secret, "Content-Type": "application/sdp" },
        body: offer.sdp,
        signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
      });
      if (!current()) return;
      if (!response.ok) throw new Error("The voice connection could not be established.");
      const sdp = await response.text();
      if (current()) await peer.setRemoteDescription({ type: "answer", sdp });
    } catch (reason) {
      if (signal.aborted || (attemptPeer && call.peer !== attemptPeer)) return;
      if (call.reconnects && call.reconnects < 2) {
        retry(call);
      } else {
        const permission = reason instanceof DOMException && ["NotAllowedError", "NotFoundError", "NotReadableError"].includes(reason.name);
        fail(call, permission ? "Allow microphone access and check that a microphone is available." :
          reason instanceof Error ? reason.message : "Live voice could not connect.");
      }
    }
  }

  function start(settings: VoiceSettings = { mode: "automatic", voice: defaultLiveVoice }) {
    if (callRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") {
      setError("Live voice requires a supported browser on HTTPS or localhost.");
      setPhase("error");
      return;
    }
    setError("");
    setPhase("connecting");
    const call: LiveCall = {
      abort: new AbortController(), settings, reconnects: 0, blocked: true, canTalk: false, pushToTalk: "idle",
    };
    callRef.current = call;
    try {
      if (typeof AudioContext !== "undefined") {
        call.audioContext = new AudioContext();
        void call.audioContext.resume().catch(() => {});
      }
    } catch {
      // The visual level meter is optional.
    }
    void connect(call);
  }

  return {
    phase, error, userCaption, assistantCaption, micMuted, speakerMuted, pushToTalk, timings, start, end,
    restart(settings: VoiceSettings) {
      end();
      start(settings);
    },
    pressToTalk() {
      const call = callRef.current;
      if (call?.canTalk && !micMuteRef.current) call.protocol?.startPushToTalk();
    },
    releaseToSend() {
      callRef.current?.protocol?.releasePushToTalk();
    },
    cancelPushToTalk() {
      callRef.current?.protocol?.cancelPushToTalk();
    },
    lostPushToTalkFocus() {
      callRef.current?.protocol?.lostPushToTalkFocus();
    },
    toggleMic() {
      micMuteRef.current = !micMuteRef.current;
      setMicMuted(micMuteRef.current);
      const call = callRef.current;
      if (micMuteRef.current) call?.protocol?.cancelPushToTalk();
      if (call) updateMicrophone(call);
    },
    toggleSpeaker() {
      speakerMuteRef.current = !speakerMuteRef.current;
      setSpeakerMuted(speakerMuteRef.current);
      updateSpeaker();
    },
    async playAudio() {
      try {
        await latest.current.speaker.current?.play();
        setError("");
      } catch {
        setError("Audio could not start. Check your browser's playback permissions.");
      }
    },
    level(speaking: boolean) {
      const analyser = speaking ? callRef.current?.output : callRef.current?.input;
      if (!analyser || (speaking ? speakerMuteRef.current : micMuteRef.current)) return 0;
      analyser.node.getByteTimeDomainData(analyser.samples);
      let squares = 0;
      for (const sample of analyser.samples) squares += ((sample - 128) / 128) ** 2;
      return Math.min(1, Math.sqrt(squares / analyser.samples.length) * 4);
    },
  };
}

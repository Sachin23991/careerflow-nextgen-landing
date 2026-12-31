import { useEffect, useRef } from "react";
import { AudioLines, Mic, MicOff, PhoneOff, Volume2, VolumeX, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { VoiceEntry } from "../../services/liveVoiceConversation";
import type { Message } from "../../types/chat";
import { useLiveVoice } from "./useLiveVoice";
import "./liveVoice.css";

interface LiveVoiceDialogProps {
  getToken?: () => Promise<string>;
  getHistory: () => readonly Pick<Message, "role" | "content">[];
  onEntry: (entry: VoiceEntry) => void;
  askSancara: (query: string, signal: AbortSignal) => Promise<string>;
  onClose: () => void;
  onDeviceVoice: () => void;
}

const labels = {
  ready: "Ready to talk",
  connecting: "Connecting",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Sancara is speaking",
  reconnecting: "Reconnecting",
  error: "Live voice unavailable",
};

export default function LiveVoiceDialog({ getToken, getHistory, onEntry, askSancara, onClose, onDeviceVoice }: LiveVoiceDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const speaker = useRef<HTMLAudioElement>(null);
  const indicator = useRef<HTMLDivElement>(null);
  const voice = useLiveVoice({
    speaker, getHistory, onEntry, askSancara,
    getToken: getToken ?? (() => Promise.reject(new Error("Sign in to start live voice."))),
  });
  const level = useRef(voice.level);
  level.current = voice.level;
  const running = voice.phase !== "ready" && voice.phase !== "error";
  const metering = voice.phase === "listening" || voice.phase === "speaking";
  const speaking = voice.phase === "speaking";

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    const element = indicator.current;
    if (!element || !metering) return;
    let frame = 0;
    let smoothed = 0;
    function animate() {
      smoothed = 0.75 * smoothed + 0.25 * level.current(speaking);
      element?.style.setProperty("--voice-level", smoothed.toFixed(3));
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      element.style.removeProperty("--voice-level");
    };
  }, [metering, speaking]);

  return (
    <dialog ref={dialog} className="live-voice-dialog" aria-labelledby="live-voice-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="live-voice-header">
        <h1 id="live-voice-title">Sancara voice</h1>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close voice">
          <X aria-hidden="true" size={22} />
        </Button>
      </div>
      <div className="live-voice-stage">
        <div ref={indicator} data-phase={voice.phase} className="live-voice-orb" aria-hidden="true">
          <AudioLines size={56} strokeWidth={1.5} />
        </div>
        <p className="live-voice-status" role="status">
          {voice.micMuted && voice.phase === "listening" ? "Microphone muted" : labels[voice.phase]}
        </p>
        {!running && voice.phase === "ready" && (
          <p className="live-voice-note">
            Live voice sends your microphone audio to OpenAI. Your transcript will appear in this conversation.
          </p>
        )}
        {voice.error && <p className="live-voice-note" role="alert">{voice.error}</p>}
        {running && (voice.userCaption || voice.assistantCaption) && (
          <p className="live-voice-caption">{voice.userCaption || voice.assistantCaption}</p>
        )}
      </div>
      <div className="live-voice-controls">
        {running ? (
          <>
            <Button variant="outline" onClick={voice.toggleMic}>
              {voice.micMuted ? <MicOff aria-hidden="true" size={18} /> : <Mic aria-hidden="true" size={18} />}
              {voice.micMuted ? "Unmute microphone" : "Mute microphone"}
            </Button>
            <Button variant="outline" onClick={voice.toggleSpeaker}>
              {voice.speakerMuted ? <VolumeX aria-hidden="true" size={18} /> : <Volume2 aria-hidden="true" size={18} />}
              {voice.speakerMuted ? "Unmute Sancara" : "Mute Sancara"}
            </Button>
            {voice.error && (voice.error.includes("Start audio")
              ? <Button onClick={() => void voice.playAudio()}>Start audio</Button>
              : <Button variant="outline" onClick={voice.restart}>Reconnect</Button>)}
            <Button variant="destructive" onClick={onClose}><PhoneOff aria-hidden="true" size={18} /> End session</Button>
          </>
        ) : (
          <>
            {getToken
              ? <Button onClick={voice.start}>{voice.phase === "error" ? "Retry live voice" : "Start live voice"}</Button>
              : <Button asChild><Link to="/login" state={{ from: "/career-assistant" }}>Sign in for live voice</Link></Button>}
            <Button variant="outline" onClick={onDeviceVoice}>Use device voice</Button>
          </>
        )}
      </div>
      <audio ref={speaker} autoPlay />
    </dialog>
  );
}

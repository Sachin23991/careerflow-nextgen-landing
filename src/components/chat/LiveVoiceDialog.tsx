import { useEffect, useRef, useState } from "react";
import { AudioLines, Mic, MicOff, PhoneOff, Volume2, VolumeX, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { defaultLiveVoice, liveVoices } from "../../config/live-voice.js";
import type { LiveVoiceMode, VoiceEntry, VoiceTiming } from "../../services/liveVoiceConversation";
import type { Message } from "../../types/chat";
import { useLiveVoice } from "./useLiveVoice";
import "./liveVoice.css";

interface LiveVoiceDialogProps {
  preferences: { language: string; tone: string };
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

const timingLabels: Record<VoiceTiming, string> = {
  "end-of-turn-to-playout": "End of turn to audio signal",
  "interruption-to-local-mute": "Interruption signal to local mute",
  tool: "Background lookup",
  "reply-timeout": "Reply timeout",
};

export default function LiveVoiceDialog({ preferences, getToken, getHistory, onEntry, askSancara, onClose, onDeviceVoice }: LiveVoiceDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const speaker = useRef<HTMLAudioElement>(null);
  const indicator = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<LiveVoiceMode>("automatic");
  const [selectedVoice, setSelectedVoice] = useState(defaultLiveVoice);
  const voice = useLiveVoice({
    speaker, getHistory, onEntry, askSancara, preferences,
    getToken: getToken ?? (() => Promise.reject(new Error("Sign in to start live voice."))),
  });
  const level = useRef(voice.level);
  level.current = voice.level;
  const running = voice.phase !== "ready" && voice.phase !== "error";
  const pushToTalk = mode === "push-to-talk";
  const metering = voice.phase === "speaking" ||
    (voice.phase === "listening" && (!pushToTalk || voice.pushToTalk === "recording") && !voice.micMuted);
  const speaking = voice.phase === "speaking";
  const timings = Object.entries(timingLabels) as [VoiceTiming, string][];
  const canPress = !voice.micMuted && ["listening", "thinking", "speaking"].includes(voice.phase) &&
    voice.pushToTalk !== "committing";
  let status = labels[voice.phase];
  if (voice.phase === "listening") {
    if (voice.micMuted) status = "Microphone muted";
    else if (pushToTalk && voice.pushToTalk === "idle") status = "Hold to talk";
    else if (voice.pushToTalk === "opening") status = "Opening microphone";
    else if (voice.pushToTalk === "draining") status = "Sending";
  }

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
          {status}
        </p>
        {!running && voice.phase === "ready" && (
          <p className="live-voice-note">
            Sancara is an AI assistant. Live voice sends microphone audio to OpenAI and saves the transcript in this conversation.
          </p>
        )}
        {voice.error && <p className="live-voice-note" role="alert">{voice.error}</p>}
        {running && (voice.userCaption || voice.assistantCaption) && (
          <div className="live-voice-caption" aria-label="Latest transcript">
            {voice.userCaption && <p><strong>You</strong> {voice.userCaption}</p>}
            {voice.assistantCaption && <p><strong>Sancara</strong> {voice.assistantCaption}</p>}
          </div>
        )}
        {Object.keys(voice.timings).length > 0 && (
          <details className="live-voice-timings">
            <summary>Voice diagnostics</summary>
            <dl>
              {timings.map(([name, label]) => {
                const sample = voice.timings[name];
                if (!sample) return null;
                return <div key={name}><dt>{label}</dt><dd>{Math.round(sample.last)} ms ({sample.count})</dd></div>;
              })}
            </dl>
          </details>
        )}
      </div>
      <div className="live-voice-controls">
        {running ? (
          <>
            {pushToTalk && (
              <Button className="live-voice-push" disabled={!canPress}
                aria-label="Hold to talk, release to send" aria-pressed={voice.pushToTalk === "recording"}
                onPointerDown={(event) => {
                  if (!event.isPrimary || event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  voice.pressToTalk();
                }}
                onPointerUp={voice.releaseToSend}
                onPointerCancel={voice.cancelPushToTalk}
                onLostPointerCapture={voice.lostPushToTalkFocus}
                onBlur={voice.lostPushToTalkFocus}
                onKeyDown={(event) => {
                  if (event.key !== " " && event.key !== "Enter") return;
                  event.preventDefault();
                  if (!event.repeat) voice.pressToTalk();
                }}
                onKeyUp={(event) => {
                  if (event.key !== " " && event.key !== "Enter") return;
                  event.preventDefault();
                  voice.releaseToSend();
                }}
                onClick={(event) => {
                  if (event.detail !== 0) return;
                  if (voice.pushToTalk === "recording" || voice.pushToTalk === "opening") voice.releaseToSend();
                  else voice.pressToTalk();
                }}>
                <Mic aria-hidden="true" size={18} />
                {voice.pushToTalk === "recording" ? "Release to send" : "Hold to talk"}
              </Button>
            )}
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
              : <Button variant="outline" onClick={() => voice.restart({ mode, voice: selectedVoice })}>Reconnect</Button>)}
            <Button variant="outline" onClick={voice.end}>Voice settings</Button>
            <Button variant="destructive" onClick={onClose}><PhoneOff aria-hidden="true" size={18} /> End session</Button>
          </>
        ) : (
          <>
            {getToken && (
              <div className="live-voice-settings">
                <label>
                  Turn-taking
                  <select value={mode} onChange={(event) => setMode(event.target.value === "push-to-talk" ? "push-to-talk" : "automatic")}>
                    <option value="automatic">Automatic</option>
                    <option value="push-to-talk">Push to talk</option>
                  </select>
                </label>
                <label>
                  Voice
                  <select value={selectedVoice} onChange={(event) => setSelectedVoice(event.target.value)}>
                    {liveVoices.map((id) => <option key={id} value={id}>{id[0].toUpperCase() + id.slice(1)}</option>)}
                  </select>
                </label>
              </div>
            )}
            {getToken
              ? <Button onClick={() => voice.start({ mode, voice: selectedVoice })}>{voice.phase === "error" ? "Retry live voice" : "Start live voice"}</Button>
              : <Button asChild><Link to="/login" state={{ from: "/career-assistant" }}>Sign in for live voice</Link></Button>}
            <Button variant="outline" onClick={onDeviceVoice}>Use device voice</Button>
          </>
        )}
      </div>
      <audio ref={speaker} autoPlay />
    </dialog>
  );
}

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUp, ArrowUpRight, AudioLines, ChevronDown, Code2, GraduationCap, Lightbulb, Mic, MicOff, PenLine, SlidersHorizontal, Square, X } from "lucide-react";
import { createRecognition, microphoneError, type BrowserSpeechRecognition } from "./browserSpeech";
import { formats, languages } from "../../config/assistant-preferences.js";
import { ResponseSettings, type Preferences } from "./ResponseSettings";

const visualExamples = [
  { icon: GraduationCap, title: "Reroot a tree", hint: "Explore DFS", text: "Visualize DFS tree rerooting for [[1,2],[1,3],[2,4],[2,5],[3,6]]. Explain the sum of distances." },
  { icon: Lightbulb, title: "Compare values", hint: "Try a bar chart", text: "Visualize: Design=12, Research=8, Testing=5" },
];

const starters = [
  { icon: GraduationCap, title: "Visualize", hint: "Explore a concept", text: "Teach me visually, step by step: " },
  { icon: PenLine, title: "Write", hint: "Refine a draft", text: "Help me rewrite this for clarity and impact. Here’s my draft: " },
  { icon: Code2, title: "Code", hint: "Check my logic", text: "Review this code for correctness. If you find a bug, show a failing example and the smallest fix.\n" },
  { icon: Lightbulb, title: "Brainstorm", hint: "Find fresh ideas", text: "Brainstorm five creative ideas for " },
];

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled: boolean;
  initialValue?: string;
  isEditing: boolean;
  welcome: boolean;
  offline: boolean;
  preferences: Preferences;
  onPreferences: (value: Preferences) => void;
  onVoice: () => void;
  onStop: () => void;
}

export function ChatInput({
  onSend, disabled, initialValue = "", isEditing, welcome, offline, preferences, onPreferences, onVoice, onStop,
}: ChatInputProps) {
  const [message, setMessage] = useState(initialValue);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [micError, setMicError] = useState("");
  const textarea = useRef<HTMLTextAreaElement>(null);
  const mic = useRef<BrowserSpeechRecognition | null>(null);
  const startTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => {
    clearTimeout(startTimer.current);
    const current = mic.current;
    if (current) {
      mic.current = null;
      current.onstart = current.onend = current.onresult = current.onerror = null;
      current.abort();
    }
  }, []);

  useEffect(() => {
    if (!textarea.current) return;
    textarea.current.style.height = "auto";
    textarea.current.style.height = `${Math.min(textarea.current.scrollHeight, 180)}px`;
  }, [message]);

  function toggleDictation() {
    if (mic.current) {
      mic.current.stop();
      return;
    }
    const current = createRecognition(preferences.language);
    if (!current || !window.isSecureContext) {
      setMicError(window.isSecureContext ? microphoneError() : "Use HTTPS or localhost for microphone access.");
      return;
    }
    mic.current = current;
    setMicError("");
    const prefix = message.trim();
    current.onstart = () => clearTimeout(startTimer.current);
    current.onresult = ({ results }) => {
      if (mic.current !== current) return;
      const words = Array.from(results, (result) => result[0].transcript.trim()).join(" ");
      setMessage([prefix, words].filter(Boolean).join(" "));
    };
    current.onerror = ({ error }) => {
      if (mic.current === current && error !== "aborted" && error !== "no-speech") setMicError(microphoneError(error));
    };
    current.onend = () => {
      if (mic.current !== current) return;
      clearTimeout(startTimer.current);
      mic.current = null;
      setRecording(false);
    };
    try {
      startTimer.current = setTimeout(() => {
        if (mic.current !== current) return;
        mic.current = null;
        current.abort();
        setRecording(false);
        setMicError("The browser microphone did not start. Try dictation again or type your message.");
      }, 12_000);
      current.start();
      setRecording(true);
    } catch {
      clearTimeout(startTimer.current);
      mic.current = null;
      setMicError(microphoneError());
    }
  }

  function send() {
    if (!message.trim() || disabled || mic.current || offline || tooLong || incomplete) return;
    onSend(message.trim());
    setMessage("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  const tooLong = message.trim().length > 32_000;
  const starter = starters.find((item) => item.text.trim() === message.trim());
  const incomplete = Boolean(starter);
  const showExamples = starter === starters[0];
  const selected = [
    preferences.language !== "auto" && languages[preferences.language],
    preferences.format !== "auto" && formats[preferences.format],
  ].filter(Boolean).join(" · ");

  return (
    <>
      {isEditing && <p className="chat-alert" role="status">Edit your message and send it again.</p>}
      <div className="chat-input" data-recording={recording || undefined} data-code={message.startsWith(starters[2].text) || undefined}>
        <textarea ref={textarea} aria-label="Message Sancara" dir="auto" value={message}
          onChange={(event) => setMessage(event.target.value)} onKeyDown={onKeyDown}
          placeholder={recording ? "Listening…" : "Ask Sancara anything…"}
          readOnly={recording} autoFocus={isEditing} rows={1} />
        <div className="chat-tools">
          <button type="button" className="chat-customize" aria-label="Customize responses"
            aria-haspopup="dialog" onClick={() => setSettingsOpen(true)} disabled={recording}>
            <SlidersHorizontal size={16} /><span>{selected || "Customize"}</span><ChevronDown size={14} />
          </button>
          {message && !recording && (
            <button type="button" aria-label="Clear message" onClick={() => {
              setMessage("");
              textarea.current?.focus();
            }}><X size={17} /></button>
          )}
          <button type="button" onClick={toggleDictation} disabled={disabled || (offline && !recording)}
            aria-label={recording ? "Stop dictation" : "Dictate message"} aria-pressed={recording}
            title={recording ? "Stop dictation" : "Dictate message"}>
            {recording ? <MicOff size={20} /> : <Mic size={20} />}
          </button>
          {disabled ? (
            <button type="button" className="chat-primary" onClick={onStop} aria-label="Stop reply"><Square size={15} fill="currentColor" /></button>
          ) : message.trim() || recording ? (
            <button type="button" className="chat-primary" onClick={send} disabled={recording || offline || tooLong || incomplete}
              aria-label="Send message"><ArrowUp size={21} /></button>
          ) : (
            <button type="button" className="chat-primary chat-speak" disabled={offline} aria-label="Start voice conversation" onClick={onVoice}>
              <AudioLines size={19} /> Voice
            </button>
          )}
        </div>
      </div>
      {recording && <p className="chat-alert" role="status">Listening for dictation</p>}
      {micError && <p className="chat-alert" role="alert">{micError}</p>}
      {tooLong && <p className="chat-alert" role="alert">Please shorten your message to 32,000 characters or fewer.</p>}
      {!recording && !tooLong && (starter || message.length > 500) && (
        <p className="chat-draft-hint" role="status">
          {starter ? (showExamples ? "Add a topic or choose an example below." :
            starter.title === "Code" ? "Paste your code and any failing input. Remove private keys first." :
            starter.title === "Write" ? "Paste your draft above." : "Add a topic above.") :
            message.trim().length.toLocaleString() + " / 32,000 characters"}
        </p>
      )}
      {welcome && (!message || showExamples) && !recording && (
        <div className="chat-prompts">
          {(showExamples ? visualExamples : starters).map(({ icon: Icon, title, hint, text }) => (
            <button key={title} type="button" aria-label={title} onClick={() => {
              setMessage(text);
              textarea.current?.focus();
            }}>
              <Icon size={19} aria-hidden="true" />
              <span>{title}<small>{hint}</small></span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      {settingsOpen && <ResponseSettings preferences={preferences} onChange={onPreferences} onClose={() => setSettingsOpen(false)} />}
    </>
  );
}

export default ChatInput;

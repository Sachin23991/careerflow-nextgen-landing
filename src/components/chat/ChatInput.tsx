import "./chat.css";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUp, Mic, MicOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { createRecognition, microphoneError, type BrowserSpeechRecognition } from "./browserSpeech";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  initialValue?: string;
  isEditing?: boolean;
}

export function ChatInput({ onSend, disabled = false, initialValue = "", isEditing = false }: ChatInputProps) {
  const [message, setMessage] = useState(initialValue);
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
    const current = createRecognition();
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
    if (!message.trim() || disabled || mic.current) return;
    onSend(message.trim());
    setMessage("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  return (
    <div>
      {isEditing && <p className="mb-2 text-sm text-muted-foreground">Edit and send your message again</p>}
      <div className={cn(
        "flex items-end gap-1 rounded-2xl border-2 bg-card p-2 shadow-sm transition-colors focus-within:border-primary",
        recording && "border-destructive/50",
      )}>
        <Textarea
          ref={textarea}
          aria-label="Message Sancara"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={recording ? "Listening…" : "Ask about your career…"}
          disabled={disabled}
          readOnly={recording}
          autoFocus={isEditing}
          rows={1}
          className="min-h-[42px] min-w-0 flex-1 resize-none border-0 bg-transparent text-base shadow-none focus-visible:ring-0"
        />
        {message && !recording && (
          <Button type="button" variant="ghost" size="icon" aria-label="Clear message" onClick={() => {
            setMessage("");
            textarea.current?.focus();
          }}>
            <X className="h-4 w-4" />
          </Button>
        )}
        <Button type="button" variant="ghost" size="icon" onClick={toggleDictation} disabled={disabled} aria-label={recording ? "Stop dictation" : "Dictate message"} aria-pressed={recording}>
          {recording ? <MicOff className="h-5 w-5 text-destructive" /> : <Mic className="h-5 w-5" />}
        </Button>
        <Button type="button" size="icon" onClick={send} disabled={!message.trim() || disabled || recording} aria-label="Send message">
          <ArrowUp className="h-5 w-5" />
        </Button>
      </div>
      {recording && <p role="status" className="mt-2 text-sm text-muted-foreground">Listening for dictation</p>}
      {micError && <p role="alert" className="mt-2 text-sm text-destructive">{micError}</p>}
    </div>
  );
}

export default ChatInput;

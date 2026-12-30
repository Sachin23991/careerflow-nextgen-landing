import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AudioLines, ChevronDown, Mic, Square } from "lucide-react";
import { ChatInput } from "./ChatInput";
import { ChatMessage } from "./ChatMessage";
import { useTeacherSession } from "./useTeacherSession";
import { Button } from "@/components/ui/button";
import { streamBotResponse } from "../../services/counselorService";
import type { Message } from "../../types/chat";

const voicePrompt = "Answer in natural spoken language with short sentences. Respond directly and ask at most one follow-up.";
const voiceStatus = {
  idle: "",
  starting: "Starting microphone",
  listening: "Listening",
  finishing: "Finishing your transcript",
  thinking: "Preparing a reply",
  speaking: "Sancara is speaking",
  paused: "Microphone paused",
};

const prompts = [
  "Practice an interview with me",
  "Help me improve a resume bullet",
  "How can I plan a career change?",
];

const makeId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (word) => word.toString(16).padStart(8, "0")).join("");

interface ChatInterfaceProps {
  owner: string | null;
  sessionId: string | null;
  onEngage: () => void;
  onNewSessionStarted: (id: string) => void;
  onMessagesChange: (messages: Message[]) => void;
}

export function ChatInterface({ owner, sessionId, onEngage, onNewSessionStarted, onMessagesChange }: ChatInterfaceProps) {
  const [saved, setSaved] = useState<Message[]>([]);
  const [local, setLocal] = useState<Message[]>([]);
  const [draft, setDraft] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const [chatError, setChatError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [editing, setEditing] = useState<Message | null>(null);
  const [failure, setFailure] = useState<Message | null>(null);
  const [following, setFollowing] = useState(true);
  const viewport = useRef<HTMLDivElement>(null);
  const conversation = useRef(sessionId);
  const request = useRef<AbortController | null>(null);
  const voice = useTeacherSession();
  const voiceActive = voice.phase !== "idle";
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const current = request.current;
      request.current = null;
      current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!owner || !sessionId) return;
    let closed = false;
    let unsubscribe: (() => void) | undefined;
    const historyFailed = () => { if (!closed) setHistoryError("Saved history is unavailable for this conversation."); };
    void import("./chatCloud").then((cloud) => {
      if (!closed) unsubscribe = cloud.watchMessages(owner, sessionId, setSaved, historyFailed);
    }).catch(historyFailed);
    return () => {
      closed = true;
      unsubscribe?.();
    };
  }, [owner, sessionId]);

  const messages = useMemo(() => {
    const savedIds = new Set(saved.map(({ id }) => id));
    return [...saved, ...local.filter(({ id }) => !savedIds.has(id))];
  }, [local, saved]);

  useEffect(() => onMessagesChange(draft ? [...messages, draft] : messages), [draft, messages, onMessagesChange]);

  useLayoutEffect(() => {
    if (following && viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight;
  }, [draft, busy, messages, following]);

  function setScrollPosition() {
    const panel = viewport.current;
    if (panel) setFollowing(panel.scrollHeight - panel.scrollTop - panel.clientHeight < 100);
  }

  async function sendMessage(inputText: string, options?: { signal: AbortSignal; onReply: (chunk: string) => void }, retry?: Message) {
    const text = inputText.trim();
    if (!text || options?.signal.aborted || (request.current && !request.current.signal.aborted)) return;
    onEngage();

    const controller = new AbortController();
    request.current = controller;
    const cancel = () => controller.abort();
    options?.signal.addEventListener("abort", cancel, { once: true });
    const active = () => request.current === controller && !controller.signal.aborted;

    setBusy(true);
    setDraft(null);
    setChatError("");
    setFailure(null);
    setEditing(null);
    setFollowing(true);

    const first = !conversation.current;
    const id = conversation.current ?? makeId();
    conversation.current = id;

    const input: Message = retry ?? { id: makeId(), role: "user", content: text, timestamp: new Date() };
    const reply: Message = { id: makeId(), role: "assistant", content: "", timestamp: new Date(input.timestamp.getTime() + 1) };
    if (!retry) setLocal((previous) => [...previous, input]);
    if (first) onNewSessionStarted(id);

    const saveFailed = () => {
      if (mounted.current) setHistoryError("Messages could not be saved to your account. You can still export them.");
    };
    const persisted = owner ? import("./chatCloud").then((cloud) => cloud.storeQuestion(owner, id, input, first).then(() => cloud)) : null;
    void persisted?.catch(saveFailed);

    let answer = "";
    let paint: ReturnType<typeof setTimeout> | undefined;
    let failed = false;
    try {
      const prompt = options ? `${voicePrompt}\n\n${text}` : text;
      await streamBotResponse(prompt, id, (chunk: string) => {
        if (!active()) return;
        answer += chunk;
        options?.onReply(chunk);
        paint ??= setTimeout(() => {
          paint = undefined;
          if (active()) setDraft({ ...reply, content: answer });
        }, 55);
      }, { signal: controller.signal });
    } catch (error) {
      if (active()) {
        failed = true;
        setChatError(answer.trim() ? "The reply stopped early. You can retry." : "Sancara could not reply. Try again.");
        setFailure(input);
        if (options) throw error;
      }
    } finally {
      options?.signal.removeEventListener("abort", cancel);
      clearTimeout(paint);
      const content = answer.trim();
      if (request.current === controller) {
        request.current = null;
        if (content) setLocal((previous) => [...previous, { ...reply, content }]);
        setBusy(false);
        setDraft(null);
      }
      if (!controller.signal.aborted && !failed && content && owner) {
        void persisted?.then((cloud) => cloud.storeReply(owner, id, { ...reply, content })).catch(saveFailed);
      }
    }
  }

  return (
    <div className="chat-layout" onFocusCapture={onEngage}>
      <div ref={viewport} className="chat-viewport" onScroll={setScrollPosition} role="region" aria-label="Conversation">
        <div className="chat-content">
          {!sessionId && !messages.length && (
            <div className="chat-start">
              <AudioLines size={29} aria-hidden="true" />
              <h1>What would you like to work on?</h1>
              <p>Practice an interview, improve your resume, or talk through your next move.</p>
              <div className="chat-prompts">
                {prompts.map((prompt) => (
                  <button type="button" key={prompt} disabled={busy || voiceActive} onClick={() => void sendMessage(prompt)}>{prompt}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((message) => <ChatMessage key={message.id} message={message} onEdit={busy || voiceActive ? undefined : setEditing} />)}
          {draft && <ChatMessage message={draft} streaming />}
          {busy && !draft && <p role="status" className="chat-wait">Sancara is preparing a reply…</p>}
        </div>
      </div>

      <div className="chat-composer">
        {!following && (
          <Button variant="outline" size="sm" onClick={() => setFollowing(true)} className="chat-jump">
            <ChevronDown size={16} aria-hidden="true" /> Jump to latest
          </Button>
        )}
        {(historyError || chatError || voice.error) && (
          <div className="chat-alert">
            {historyError && <p role="status">{historyError}</p>}
            {(chatError || voice.error) && <p role="alert">{voice.error || chatError}</p>}
            {!voiceActive && failure && !busy && <button type="button" onClick={() => void sendMessage(failure.content, undefined, failure)}>Retry reply</button>}
          </div>
        )}

        {voiceActive ? (
          <section className="chat-voice" aria-label="Voice controls">
            <div className="chat-voice-heading">
              <p role="status"><Mic size={18} aria-hidden="true" /> {voiceStatus[voice.phase]}</p>
              <label><input type="checkbox" checked={voice.automatic} onChange={(event) => voice.setAutomatic(event.target.checked)} /> Auto-send</label>
            </div>
            {voice.transcript && <p className="chat-voice-transcript">{voice.transcript}</p>}
            {voice.phase === "listening" && <p className="chat-voice-help">
              {voice.automatic ? "Pause when you’re done, or choose Send now." : "Speak at your own pace and choose Send now when you’re done."}
            </p>}
            <div className="chat-voice-actions">
              {voice.phase === "listening" && <Button size="sm" onClick={voice.finish} disabled={!voice.transcript.trim()}>Send now</Button>}
              {voice.phase === "paused" && <Button variant="outline" size="sm" onClick={voice.listen}>Retry microphone</Button>}
              {(voice.phase === "speaking" || voice.phase === "thinking") &&
                <Button variant="outline" size="sm" onClick={voice.listen}>Interrupt and listen</Button>}
              <Button variant="outline" size="sm" onClick={voice.end}>Switch to text</Button>
            </div>
          </section>
        ) : (
          <div className="chat-composer-row">
            <ChatInput onSend={(text) => void sendMessage(text)} disabled={busy} key={editing?.id} initialValue={editing?.content} isEditing={Boolean(editing)} />
            {busy ? (
              <Button type="button" variant="outline" onClick={() => request.current?.abort()}><Square size={16} aria-hidden="true" />Stop reply</Button>
            ) : (
              <Button type="button" variant="outline" onClick={() => {
                onEngage();
                voice.start((text, signal, onReply) => sendMessage(text, { signal, onReply }));
              }}><Mic size={16} aria-hidden="true" />Start voice conversation</Button>
            )}
          </div>
        )}
        <p className="chat-disclaimer">Sancara can make mistakes. Check important information.</p>
      </div>
    </div>
  );
}

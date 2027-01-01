import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Mic, MicOff, Volume2, VolumeX, WifiOff } from "lucide-react";
import { defaults } from "../../config/assistant-preferences.js";
import { SancaraMark } from "./SancaraMark";
import { ChatInput } from "./ChatInput";
import { ChatMessage } from "./ChatMessage";
import { useTeacherSession } from "./useTeacherSession";
import { Button } from "@/components/ui/button";
import { AnswerFormatError, streamSancaraReply } from "../../services/sancaraReply";
import type { VoiceEntry } from "../../services/liveVoiceConversation";
import type { Message } from "../../types/chat";

const LiveVoiceDialog = lazy(() => import("./LiveVoiceDialog"));

const voiceStatus = {
  idle: "",
  starting: "Starting microphone",
  listening: "Listening",
  finishing: "Finishing your transcript",
  thinking: "Preparing a reply",
  speaking: "Sancara is speaking",
  paused: "Microphone paused",
};


const makeId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (word) => word.toString(16).padStart(8, "0")).join("");

interface ChatInterfaceProps {
  initialPrompt?: string;
  owner: string | null;
  sessionId: string | null;
  getVoiceToken?: () => Promise<string>;
  onEngage: () => void;
  onNewSessionStarted: (id: string) => void;
  onMessagesChange: (messages: Message[]) => void;
}

export function ChatInterface({ owner, sessionId, initialPrompt, getVoiceToken, onEngage, onNewSessionStarted, onMessagesChange }: ChatInterfaceProps) {
  const [saved, setSaved] = useState<Message[]>([]);
  const [local, setLocal] = useState<Message[]>([]);
  const [draft, setDraft] = useState<Message | null>(null);
  const [busy, setBusy] = useState(false);
  const [chatError, setChatError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [editing, setEditing] = useState<Message | null>(null);
  const [failure, setFailure] = useState<Message | null>(null);
  const [following, setFollowing] = useState(true);
  const [liveVoiceOpen, setLiveVoiceOpen] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const readingFrom = useRef<string>();
  const conversation = useRef(sessionId);
  const request = useRef<AbortController | null>(null);
  const voiceWrites = useRef(Promise.resolve());
  const voiceToolSession = useRef<string>();
  const [preferences, setPreferences] = useState(defaults);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [loadingHistory, setLoadingHistory] = useState(Boolean(owner && sessionId));
  const voice = useTeacherSession(preferences);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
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
    const historyFailed = () => {
      if (closed) return;
      setLoadingHistory(false);
      setHistoryError("Saved history is unavailable for this conversation.");
    };
    void import("./chatCloud").then((cloud) => {
      if (!closed) unsubscribe = cloud.watchMessages(owner, sessionId, (entries) => {
        if (closed) return;
        setSaved(entries);
        setLoadingHistory(false);
      }, historyFailed);
    }).catch(historyFailed);
    return () => {
      closed = true;
      unsubscribe?.();
    };
  }, [owner, sessionId]);

  const messages = useMemo(() => {
    const savedIds = new Set(saved.map(({ id }) => id));
    return [...saved, ...local.filter(({ id }) => !savedIds.has(id))]
      .sort((first, second) => first.timestamp.getTime() - second.timestamp.getTime());
  }, [local, saved]);
  const history = useRef(messages);
  history.current = messages;

  useEffect(() => onMessagesChange(draft ? [...messages, draft] : messages), [draft, messages, onMessagesChange]);

  useLayoutEffect(() => {
    const panel = viewport.current;
    if (!panel || !following) return;
    const follow = () => {
      // Keep the opening of a long reply in view until the reader scrolls.
      const reply = readingFrom.current && panel.querySelector<HTMLElement>('[data-reply-id="' + readingFrom.current + '"]');
      if (!reply) {
        panel.scrollTop = panel.scrollHeight;
        return;
      }
      const start = reply.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 14;
      panel.scrollTop = Math.max(0, Math.min(panel.scrollHeight - panel.clientHeight, start));
    };
    follow();
    if (!panel.firstElementChild || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(follow);
    observer.observe(panel.firstElementChild);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [following]);

  function setScrollPosition() {
    const panel = viewport.current;
    if (!panel) return;
    const atEnd = panel.scrollHeight - panel.scrollTop - panel.clientHeight < 36;
    if (atEnd && !following) readingFrom.current = undefined;
    setFollowing(atEnd);
  }

  function startDeviceVoice() {
    setLiveVoiceOpen(false);
    voice.start((text, signal, onReply) => sendMessage(text, { signal, onReply }));
  }

  function addLiveEntry(entry: VoiceEntry) {
    readingFrom.current = undefined;
    const first = !conversation.current;
    const id = conversation.current ?? makeId();
    conversation.current = id;
    const message = { ...entry, id: makeId() };
    setLocal((previous) => [...previous, message]);
    setFollowing(true);
    if (first) onNewSessionStarted(id);
    if (owner) {
      voiceWrites.current = voiceWrites.current.then(async () => {
        const cloud = await import("./chatCloud");
        if (first || message.role === "user") await cloud.storeQuestion(owner, id, message, first);
        else await cloud.storeReply(owner, id, message);
      }).catch(() => {
        if (mounted.current) setHistoryError("Voice messages could not be saved to your account. You can still export them.");
      });
    }
  }

  async function askSancara(query: string, signal: AbortSignal) {
    let answer = "";
    const toolSession = voiceToolSession.current ??= makeId();
    await streamSancaraReply(query, toolSession, (chunk) => { answer += chunk; }, { signal, history: history.current, preferences });
    signal.throwIfAborted();
    if (answer.trim()) addLiveEntry({ role: "assistant", content: answer.trim(), timestamp: new Date() });
    return answer;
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
    readingFrom.current = options ? undefined : reply.id;
    const retryIndex = retry ? history.current.findIndex(({ id }) => id === retry.id) : -1;
    const priorMessages = retryIndex >= 0 ? history.current.slice(0, retryIndex) : history.current;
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
    const started = performance.now();
    const measure = (label: string) => {
      performance.measure?.("sancara.chat." + label, { start: started, end: performance.now() });
    };
    try {
      await streamSancaraReply(text, id, (chunk) => {
        if (!active()) return;
        if (!answer && chunk) measure("first-chunk");
        answer += chunk;
        options?.onReply(chunk);
        paint ??= setTimeout(() => {
          paint = undefined;
          if (active()) setDraft({ ...reply, content: answer });
        }, 55);
      }, { signal: controller.signal, voice: Boolean(options), history: priorMessages, preferences });
      if (!answer.trim()) throw new Error("Empty response");
    } catch (error) {
      if (active()) {
        failed = true;
        const reason = error instanceof Error ? error : null;
        let detail = "Sancara couldn’t connect. Check your connection and retry.";
        if (error instanceof AnswerFormatError) detail = error.message;
        else if (reason?.message.includes("HTTP 429")) detail = "Too many requests. Wait a moment before retrying.";
        else if (reason?.message.includes("HTTP 5") || reason?.message.includes("model failed")) detail = "Sancara is temporarily unavailable. Try again shortly.";
        else if (reason?.message.includes("HTTP 4")) detail = "The request was declined. Check your message and try again.";
        else if (reason?.message.includes("too long")) detail = "The reply timed out. Try again or split your question into parts.";
        else if (answer.trim()) detail = "The reply stopped early. Retry to get the full answer.";
        setChatError(detail);
        setFailure(input);
        if (options) throw error;
      }
    } finally {
      options?.signal.removeEventListener("abort", cancel);
      clearTimeout(paint);
      measure(controller.signal.aborted ? "cancelled" : failed ? "failed" : "complete");
      const content = answer.trim();
      if (request.current === controller) {
        request.current = null;
        if (content && !failed) setLocal((previous) => [...previous, { ...reply, content }]);
        setBusy(false);
        setDraft(null);
      }
      if (!controller.signal.aborted && !failed && content && owner) {
        void persisted?.then((cloud) => cloud.storeReply(owner, id, { ...reply, content })).catch(saveFailed);
      }
    }
  }

  const welcome = !sessionId && !messages.length && !voiceActive;
  const last = messages.at(-1);

  return (
    <div className="chat-layout" data-welcome={welcome || undefined} onFocusCapture={onEngage}>
      <div className="sr-only" role="status">{!busy && last?.role === "assistant" ? "Sancara replied. " + last.content : ""}</div>
      <div ref={viewport} className="chat-viewport" onScroll={setScrollPosition} role="region" aria-label="Conversation" tabIndex={welcome ? -1 : 0}>
        <div className="chat-content">
          {loadingHistory && <p className="chat-wait" role="status"><span />Loading conversation…</p>}
          {welcome && (
            <div className="chat-start">
              <SancaraMark />
              <span className="chat-welcome-label">Sancara AI</span>
              <h1>How can I <em>help</em> today?</h1>
            </div>
          )}
          {messages.map((message, index) => (
            <ChatMessage key={message.id} message={message} previous={messages[index - 1]}
              onEdit={busy || voiceActive ? undefined : setEditing} />
          ))}
          {draft && <ChatMessage message={draft} streaming />}
          {!voiceActive && !busy && !editing && !offline && last?.role === "assistant" && (
            <div className="chat-followups">
              <button type="button" onClick={() => void sendMessage("Explain that in simpler words, keeping the key details.")}>Explain simply</button>
              <button type="button" onClick={() => void sendMessage("Show me one concrete example of that, worked through step by step.")}>Show an example</button>
            </div>
          )}
          {busy && !draft && <p role="status" className="chat-wait"><span />Sancara is preparing a reply…</p>}
        </div>
      </div>

      <div className="chat-composer">
        {!following && (
          <Button variant="outline" size="sm" onClick={() => { readingFrom.current = undefined; setFollowing(true); }} className="chat-jump">
            <ChevronDown size={16} aria-hidden="true" /> Jump to latest
          </Button>
        )}
        {offline && <p role="status" className="chat-offline"><WifiOff size={16} /> Offline. You can draft a message and send it when you reconnect.</p>}
        {(historyError || chatError || voice.error) && (
          <div className="chat-alert">
            {historyError && <p role="status">{historyError}</p>}
            {(chatError || voice.error) && <p role="alert">{voice.error || chatError}</p>}
            {!voiceActive && failure && !busy && <button type="button" disabled={offline} onClick={() => void sendMessage(failure.content, undefined, failure)}>Retry reply</button>}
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
              {voice.phase === "paused" && !voice.micPaused && <Button variant="outline" size="sm" onClick={voice.listen}>Retry microphone</Button>}
              {(voice.phase === "speaking" || voice.phase === "thinking") &&
                <Button variant="outline" size="sm" onClick={voice.listen}>{voice.micPaused ? "Stop reply" : "Interrupt and listen"}</Button>}
              <Button variant="outline" size="sm" onClick={voice.toggleMute}>
                {voice.muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
                {voice.muted ? "Unmute Sancara" : "Mute Sancara"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => voice.setMicPaused(!voice.micPaused)}>
                {voice.micPaused ? <MicOff size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
                {voice.micPaused ? "Resume microphone" : "Pause microphone"}
              </Button>
              <Button variant="outline" size="sm" onClick={voice.end}>Switch to text</Button>
            </div>
          </section>
        ) : (
          <ChatInput onSend={(text) => void sendMessage(text)} disabled={busy} key={editing?.id}
            initialValue={editing?.content ?? (welcome ? initialPrompt : undefined)} isEditing={Boolean(editing)} offline={offline || loadingHistory} welcome={welcome}
            preferences={preferences} onPreferences={setPreferences} onStop={() => request.current?.abort()}
            onVoice={() => {
              onEngage();
              setLiveVoiceOpen(true);
            }} />
        )}
      </div>
      <p className="chat-disclaimer">Sancara can make mistakes. Check important information.</p>
      {liveVoiceOpen && (
        <Suspense fallback={<p role="status" className="chat-wait">Opening voice…</p>}>
          <LiveVoiceDialog preferences={preferences} getToken={getVoiceToken} getHistory={() => history.current}
            onEntry={addLiveEntry} askSancara={askSancara}
            onClose={() => setLiveVoiceOpen(false)} onDeviceVoice={startDeviceVoice} />
        </Suspense>
      )}
    </div>
  );
}

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import type { User } from "firebase/auth";
import { toast } from "sonner";
import { MainHeader } from "../components/chat/MainHeader";
import { ChatInterface } from "../components/chat/ChatInterface";
import type { Message } from "../types/chat";
import "./assistant.css";

const HistorySidebar = lazy(() => import("../components/chat/HistorySidebar").then((module) => ({ default: module.HistorySidebar })));

export default function CareerAssistant() {
  const { state } = useLocation();
  const [practice, setPractice] = useState(() => typeof state?.practice === "string" ?
    "Help me practice this interview question. Ask me “" + state.practice + "” Wait for my answer, then give specific feedback." : "");
  const [user, setUser] = useState<User | null>(null);
  const [owner, setOwner] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const account = useRef<string | null>(null);
  const engaged = useRef(false);
  const visibleMessages = useRef<Message[]>([]);
  const receiveMessages = useRef((messages: Message[]) => { visibleMessages.current = messages; }).current;

  useEffect(() => {
    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    void Promise.all([import("../firebaseAuth"), import("firebase/auth")]).then(([{ auth }, { onAuthStateChanged }]) => {
      if (disposed) return;
      unsubscribe = onAuthStateChanged(auth, (current) => {
        const uid = current?.uid ?? null;
        if (account.current !== uid && (account.current || !engaged.current)) {
          setOwner(uid);
          setSessionId(null);
          setVersion((value) => value + 1);
          setHistoryOpen(false);
          visibleMessages.current = [];
        }
        account.current = uid;
        setUser(current);
      });
    }).catch(() => {
      if (!disposed) toast.error("Account history is unavailable. You can still chat as a guest.");
    });

    return () => {
      disposed = true;
      unsubscribe?.();
    };
  }, []);

  function selectSession(id: string | null) {
    setPractice("");
    setHistoryOpen(false);
    if (id && owner === user?.uid && id === sessionId) return;
    engaged.current = Boolean(id);
    visibleMessages.current = [];
    setOwner(user?.uid ?? null);
    setSessionId(id);
    setVersion((value) => value + 1);
  }

  async function downloadPdf() {
    const messages = visibleMessages.current;
    if (!messages.length) {
      toast.info("Start a conversation before downloading it.");
      return;
    }
    setDownloading(true);
    try {
      const title = messages.find((message) => message.role === "user")?.content.slice(0, 60) || "Sancara Conversation";
      const { generateConversationPdf } = await import("../lib/pdfGenerator");
      await generateConversationPdf(title, messages);
    } catch {
      toast.error("Could not download the conversation. Try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="workspace assistant-page" onKeyDown={(event) => {
      if (event.key === "Escape" && historyOpen) {
        setHistoryOpen(false);
        document.querySelector<HTMLButtonElement>('[aria-controls="assistant-history"]')?.focus();
      }
    }}>
      <MainHeader
        signedIn={Boolean(user)}
        historyOpen={historyOpen}
        onToggleHistory={() => setHistoryOpen((value) => !value)}
        onNewChat={() => selectSession(null)}
        onDownloadPdf={downloadPdf}
        downloading={downloading}
      />
      <div className="assistant-workspace">
        {user && (
          <div id="assistant-history" className={historyOpen ? "assistant-history assistant-history-open" : "assistant-history"}>
            <Suspense fallback={<p className="p-4 text-sm text-muted-foreground" role="status">Loading history…</p>}>
              <HistorySidebar key={user.uid} user={user} currentSessionId={owner === user.uid ? sessionId : null} onSelectSession={selectSession} />
            </Suspense>
          </div>
        )}
        <main className="assistant-main">
          <ChatInterface
            key={version}
            initialPrompt={practice}
            owner={owner}
            sessionId={sessionId}
            getVoiceToken={user ? () => user.getIdToken() : undefined}
            onEngage={() => { engaged.current = true; }}
            onNewSessionStarted={setSessionId}
            onMessagesChange={receiveMessages}
          />
        </main>
      </div>
    </div>
  );
}

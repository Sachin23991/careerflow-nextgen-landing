import { useEffect, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { collection, doc, getDocs, limit, onSnapshot, orderBy, query, updateDoc, writeBatch } from "firebase/firestore";
import { Check, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { db } from "../../firebase";

interface Session {
  id: string;
  title: string;
}

interface HistorySidebarProps {
  user: User;
  currentSessionId: string | null;
  onSelectSession: (id: string | null) => void;
}

export function HistorySidebar({ user, currentSessionId, onSelectSession }: HistorySidebarProps) {
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const uid = user.uid;
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(40);
  const [hasMore, setHasMore] = useState(false);
  const term = search.trim().toLocaleLowerCase();
  const matches = term ? sessions.filter((session) => session.title.toLocaleLowerCase().includes(term)) : sessions;

  useEffect(() => onSnapshot(
    query(collection(db, "users", uid, "sessions"), orderBy("createdAt", "desc"), limit(pageSize + 1)),
    (snapshot) => {
      setHasMore(snapshot.size > pageSize);
      setSessions(snapshot.docs.slice(0, pageSize).map((entry) => {
        const title = entry.data().title;
        return { id: entry.id, title: typeof title === "string" && title.trim() ? title : "Untitled chat" };
      }));
      setState("ready");
    },
    () => setState("error"),
  ), [uid, attempt, pageSize]);

  async function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || !title.trim() || working) return;
    setWorking(true);
    try {
      await updateDoc(doc(db, "users", uid, "sessions", editing), { title: title.trim() });
      setEditing(null);
    } catch {
      toast.error("Could not rename this conversation. Try again.");
    } finally {
      setWorking(false);
    }
  }

  async function remove() {
    if (!deleteId || working) return;
    setWorking(true);
    if (currentSessionId === deleteId) onSelectSession(null);
    const session = doc(db, "users", uid, "sessions", deleteId);
    try {
      const messages = await getDocs(collection(session, "messages"));
      const documents = [...messages.docs.map((message) => message.ref), session];
      for (let index = 0; index < documents.length; index += 400) {
        const batch = writeBatch(db);
        documents.slice(index, index + 400).forEach((entry) => batch.delete(entry));
        await batch.commit();
      }
      setDeleteId(null);
    } catch {
      toast.error("Could not delete this conversation. Try again.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <aside className="chat-history" aria-label="Chat history">
      <div className="chat-history-header">
        <h2>History</h2>
        <button type="button" onClick={() => onSelectSession(null)}><Plus size={16} aria-hidden="true" /> New chat</button>
      </div>
      <label className="history-search">
        <Search size={16} aria-hidden="true" />
        <input type="search" placeholder="Search chats" aria-label="Search chat titles" value={search}
          onChange={(event) => setSearch(event.target.value)} />
      </label>
      {state === "loading" && <p role="status">Loading history…</p>}
      {state === "error" && (
        <p role="status">Could not load saved chats. <button type="button" onClick={() => {
          setState("loading");
          setAttempt((value) => value + 1);
        }}>Retry</button></p>
      )}
      {state === "ready" && !sessions.length && <p>Saved conversations appear here.</p>}
      <ul>
        {matches.map((session) => (
          <li key={session.id}>
            {deleteId === session.id ? (
              <div className="chat-history-confirm">
                <p>Delete this conversation?</p>
                <button type="button" disabled={working} onClick={remove}>Delete conversation</button>
                <button type="button" disabled={working} onClick={() => setDeleteId(null)}>Cancel</button>
              </div>
            ) : editing === session.id ? (
              <form className="chat-history-row" onSubmit={rename}>
                <input autoFocus aria-label="Conversation name" value={title} onChange={(event) => setTitle(event.target.value)} onKeyDown={(event) => {
                  if (event.key === "Escape" && !working) setEditing(null);
                }} maxLength={80} />
                <button type="submit" aria-label="Save name" disabled={working || !title.trim()}><Check size={16} aria-hidden="true" /></button>
                <button type="button" aria-label="Cancel rename" disabled={working} onClick={() => setEditing(null)}><X size={16} aria-hidden="true" /></button>
              </form>
            ) : (
              <div className="chat-history-row" data-selected={session.id === currentSessionId || undefined}>
                <button type="button" className="chat-history-open" title={session.title} aria-current={session.id === currentSessionId ? "true" : undefined} onClick={() => onSelectSession(session.id)}>
                  {session.title}
                </button>
                <button type="button" disabled={working} aria-label="Rename chat" title="Rename chat" onClick={() => { setDeleteId(null); setTitle(session.title); setEditing(session.id); }}>
                  <Pencil size={15} aria-hidden="true" />
                </button>
                <button type="button" disabled={working} aria-label="Delete chat" title="Delete chat" onClick={() => { setEditing(null); setDeleteId(session.id); }}>
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {state === "ready" && sessions.length > 0 && !matches.length && (
        <p role="status">{hasMore ? "No matches in loaded chats." : "No matching chats."}</p>
      )}
      {hasMore && state === "ready" && (
        <button type="button" className="text-sm" onClick={() => setPageSize((size) => size + 40)}>Load older chats</button>
      )}
    </aside>
  );
}

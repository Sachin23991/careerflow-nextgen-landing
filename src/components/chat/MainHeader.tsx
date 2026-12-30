import { AudioLines, Download, History, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

export function MainHeader({
  signedIn,
  historyOpen,
  onToggleHistory,
  onNewChat,
  onDownloadPdf,
  downloading,
}: {
  signedIn: boolean;
  historyOpen: boolean;
  onToggleHistory: () => void;
  onNewChat: () => void;
  onDownloadPdf: () => void;
  downloading: boolean;
}) {
  return (
    <header className="assistant-header">
      <Link to="/" className="assistant-brand">
        <span className="chat-avatar"><AudioLines size={20} aria-hidden="true" /></span>
        <span>Sancara <small>CareerFlow</small></span>
      </Link>
      <div className="assistant-header-actions">
        {signedIn && (
          <Button type="button" variant="ghost" size="icon" className="md:hidden" aria-label="Chat history" aria-expanded={historyOpen} onClick={onToggleHistory}>
            <History size={18} aria-hidden="true" />
          </Button>
        )}
        <Button type="button" variant="ghost" size="icon" aria-label="New chat" title="New chat" onClick={onNewChat}><Plus size={19} aria-hidden="true" /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label="Download conversation" title="Download conversation" disabled={downloading} onClick={onDownloadPdf}>
          <Download size={18} aria-hidden="true" />
        </Button>
        <ThemeToggle />
        {signedIn
          ? <Link className="assistant-account-link" to="/dashboard">Dashboard</Link>
          : <Link className="assistant-account-link" to="/login" state={{ from: "/career-assistant" }}>Sign in</Link>}
      </div>
    </header>
  );
}

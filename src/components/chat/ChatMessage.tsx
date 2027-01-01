import { lazy, memo, Suspense, useEffect, useMemo, useState } from "react";
import { lessonFromAnswer, localLesson, visualRequest } from "../../services/visualLesson";
import { AudioLines, Check, ChevronDown, Copy, Pencil } from "lucide-react";
import { toast } from "sonner";
import type { Message } from "../../types/chat";

const ReplyMarkdown = lazy(() => import("./ReplyMarkdown"));
const VisualLesson = lazy(() => import("./VisualLesson"));

export const ChatMessage = memo(function ChatMessage({
  message, previous,
  streaming = false,
  onEdit,
}: {
  message: Message;
  previous?: Message;
  streaming?: boolean;
  onEdit?: (message: Message) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const incoming = message.role === "assistant";
  const long = !incoming && (message.content.length > 780 || message.content.split("\n", 10).length >= 10);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const preview = useMemo(() => incoming ? undefined : localLesson(message.content), [incoming, message.content]);
  const lesson = useMemo(() => {
    if (!incoming || streaming || previous?.role !== "user" || !visualRequest(previous.content) || localLesson(previous.content)) return;
    return lessonFromAnswer(message.content);
  }, [incoming, streaming, previous, message.content]);
  const plain = <p className="whitespace-pre-wrap">{message.content}</p>;
  const includesMarkdown = /[#*_`|>\n]/.test(message.content) || message.content.includes("[");

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
    } catch {
      toast.error("Could not access the clipboard.");
    }
  }

  const article = (
    <article className={incoming ? "chat-message chat-message-assistant" : "chat-message chat-message-user"}
      data-reply-id={incoming ? message.id : undefined} aria-label={incoming ? "Sancara" : "You"}>
      <div className="chat-message-body">
        {incoming && <div className="reply-byline"><span className="chat-avatar"><AudioLines size={16} aria-hidden="true" /></span>Sancara</div>}
        {lesson && <Suspense fallback={null}><VisualLesson lesson={lesson} /></Suspense>}
        <div className="chat-text" dir="auto" data-collapsed={long && !expanded || undefined}>
          {incoming && (!streaming || message.content.length < 5000) && includesMarkdown
            ? <Suspense fallback={plain}><ReplyMarkdown content={message.content} foldTable={Boolean(lesson)} /></Suspense>
            : plain}
        </div>
        {!streaming && (
          <div className="chat-message-actions">
            {long && (
              <button type="button" className="chat-expand" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? "Show less" : "Show full message"} <ChevronDown size={14} />
              </button>
            )}
            {incoming ? (
              <button type="button" onClick={copyMessage} aria-label={copied ? "Reply copied" : "Copy reply"} title={copied ? "Copied" : "Copy reply"}>
                {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              </button>
            ) : onEdit && (
              <button type="button" onClick={() => onEdit(message)} aria-label="Edit and resend message" title="Edit and resend">
                <Pencil size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
  return preview ? (
    <>
      {article}
      <Suspense fallback={null}><VisualLesson lesson={preview} /></Suspense>
    </>
  ) : article;
});

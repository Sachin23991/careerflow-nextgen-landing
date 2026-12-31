import { lazy, memo, Suspense, useState } from "react";
import { AudioLines, Check, Copy, Pencil } from "lucide-react";
import { toast } from "sonner";
import type { Message } from "../../types/chat";

const ReplyMarkdown = lazy(() => import("./ReplyMarkdown"));

export const ChatMessage = memo(function ChatMessage({
  message,
  streaming = false,
  onEdit,
}: {
  message: Message;
  streaming?: boolean;
  onEdit?: (message: Message) => void;
}) {
  const [copied, setCopied] = useState(false);
  const incoming = message.role === "assistant";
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

  return (
    <article className={incoming ? "chat-message chat-message-assistant" : "chat-message chat-message-user"} aria-label={incoming ? "Sancara" : "You"}>
      {incoming && <span className="chat-avatar"><AudioLines size={17} aria-hidden="true" /></span>}
      <div className="chat-message-body">
        <div className="chat-text" dir="auto">
          {incoming && !streaming && includesMarkdown
            ? <Suspense fallback={plain}><ReplyMarkdown content={message.content} /></Suspense>
            : plain}
        </div>
        {!streaming && (
          <div className="chat-message-actions">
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
});

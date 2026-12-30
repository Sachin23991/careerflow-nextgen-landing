import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function ReplyMarkdown({ content }: { content: string }) {
  return (
    <div className="reply-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
          table: ({ children }) => <div className="reply-table"><table>{children}</table></div>,
          img: ({ alt }) => alt ? <span>{alt}</span> : null,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function ReplyMarkdown({ content, foldTable = false }: { content: string; foldTable?: boolean }) {
  return (
    <div className="reply-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
          table: ({ children }) => {
            const table = <div className="reply-table"><table>{children}</table></div>;
            return foldTable ? <details><summary className="cursor-pointer">View table</summary>{table}</details> : table;
          },
          img: ({ alt }) => alt ? <span>{alt}</span> : null,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, WrapText } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";

function CodeBlock({ children, language }: { children: ReactNode; language: string }) {
  const block = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  const [wrapped, setWrapped] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText((block.current?.textContent ?? "").replace(/\n$/, ""));
      setCopied(true);
    } catch {
      toast.error("Could not copy the code. Select the text to copy it manually.");
    }
  }

  return (
    <div className="reply-code">
      <div className="reply-code-header">
        <span>{language || "Code"}</span>
        <button type="button" aria-pressed={wrapped} aria-label="Wrap code" title="Wrap code" onClick={() => setWrapped(!wrapped)}>
          <WrapText size={16} />
        </button>
        <button type="button" onClick={copy} aria-label={copied ? "Code copied" : "Copy code"}>
          {copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre ref={block} tabIndex={0} data-wrap={wrapped || undefined}>{children}</pre>
    </div>
  );
}

export default function ReplyMarkdown({ content, foldTable = false }: { content: string; foldTable?: boolean }) {
  return (
    <div className="reply-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
          pre: ({ children, node }) => {
            const child = node?.children[0];
            const classes = child?.type === "element" ? child.properties.className : [];
            const language = String(classes).match(/language-([\w+#.-]{1,30})/)?.[1] ?? "";
            return <CodeBlock language={language}>{children}</CodeBlock>;
          },
          table: ({ children }) => {
            const table = <div className="reply-table" tabIndex={0}><table>{children}</table></div>;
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

import type { Message } from "../types/chat";

const requiresSystemFont = /[^\t\r\n\u0020-\u007e\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/u;

async function printConversation(title: string, messages: Message[]) {
  const frame = document.createElement("iframe");
  frame.title = "Printable conversation";
  frame.style.cssText = "position:fixed;width:1px;height:1px;left:-100px;border:0;";
  document.body.append(frame);
  const page = frame.contentDocument;
  const viewer = frame.contentWindow;
  if (!page || !viewer) {
    frame.remove();
    throw new Error("Could not prepare the print view.");
  }

  page.title = title;
  const css = page.createElement("style");
  css.textContent = "@page{margin:15mm}body{font:11pt/1.5 system-ui,sans-serif;color:#111}h1,h2{break-after:avoid}h2{font-size:11pt}p{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 14pt}";
  page.head.append(css);
  const heading = page.createElement("h1");
  heading.dir = "auto";
  heading.textContent = title;
  page.body.append(heading);
  for (const message of messages) {
    const label = page.createElement("h2");
    const author = message.role === "user" ? "You" : "Sancara";
    label.textContent = `${author} · ${message.timestamp.toLocaleTimeString()}`;
    const paragraph = page.createElement("p");
    paragraph.dir = "auto";
    paragraph.textContent = message.content;
    page.body.append(label, paragraph);
  }

  await page.fonts?.ready;
  const cleanup = setTimeout(() => frame.remove(), 120_000);
  viewer.addEventListener("afterprint", () => {
    clearTimeout(cleanup);
    frame.remove();
  }, { once: true });
  viewer.focus();
  viewer.print();
}

export async function generateConversationPdf(sessionTitle: string, messages: Message[]) {
  if (requiresSystemFont.test(sessionTitle) || messages.some(({ content }) => requiresSystemFont.test(content))) {
    await printConversation(sessionTitle, messages);
    return;
  }

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 16;
  const bottom = height - margin;
  let y = 21;

  doc.setProperties({ title: sessionTitle, author: "CareerFlow" });

  function line(text: string, x: number, lineHeight: number) {
    if (y + lineHeight > bottom) {
      doc.addPage();
      y = 21;
    }
    doc.text(text, x, y);
    y += lineHeight;
  }

  function paragraph(text: string, x: number, lineHeight: number) {
    const lines: string[] = doc.splitTextToSize(text, width - x - margin);
    lines.forEach((textLine) => line(textLine, x, lineHeight));
  }

  doc.setFont("helvetica", "bold").setFontSize(18);
  paragraph(sessionTitle, margin, 8);
  doc.setFont("helvetica", "normal").setFontSize(10);
  if (messages[0]) line(messages[0].timestamp.toLocaleDateString(), margin, 7);
  y += 4;

  for (const message of messages) {
    if (y + 12 > bottom) {
      doc.addPage();
      y = 21;
    }
    doc.setFont("helvetica", "bold").setFontSize(10);
    const author = message.role === "user" ? "You" : "Sancara AI";
    line(`${author}  •  ${message.timestamp.toLocaleTimeString()}`, margin, 6);
    doc.setFont("helvetica", "normal").setFontSize(10);
    paragraph(message.content, margin + 2, 5);
    y += 4;
  }

  const pages = doc.getNumberOfPages();
  for (let number = 1; number <= pages; number++) {
    doc.setPage(number);
    doc.setFont("helvetica", "normal").setFontSize(8);
    doc.text(`${number} / ${pages}`, width - margin, height - 8, { align: "right" });
  }

  const filename = sessionTitle.replace(/[<>:"/\\|?*]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "Sancara Conversation";
  doc.save(`${filename}.pdf`);
}

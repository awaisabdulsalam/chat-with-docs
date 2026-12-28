import type { ReactNode } from "react";

/*
 * A small Markdown renderer for answers: paragraphs, headings, lists, code
 * fences, bold and inline code. It only builds React elements (never raw HTML),
 * so document or model text cannot inject markup.
 */

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g).map((part, i) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      return <code key={i}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

const BULLET = /^\s*[-*•]\s+/;
const NUMBER = /^\s*(\d+)[.)]\s+/;
const HEADING = /^#{1,6}\s+/;
const FENCE = /^\s*```/;

export function Answer({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  const at = (n: number) => lines[n] ?? "";

  while (i < lines.length) {
    const line = at(i);
    const key = i;
    if (line.trim() === "") {
      i++;
    } else if (FENCE.test(line)) {
      const code: string[] = [];
      for (i++; i < lines.length && !FENCE.test(at(i)); i++) code.push(at(i));
      i++;
      blocks.push(
        <pre key={key}>
          <code>{code.join("\n")}</code>
        </pre>,
      );
    } else if (HEADING.test(line)) {
      blocks.push(<h3 key={key}>{inline(line.replace(HEADING, ""))}</h3>);
      i++;
    } else if (BULLET.test(line) || NUMBER.test(line)) {
      const marker = BULLET.test(line) ? BULLET : NUMBER;
      const items: string[] = [];
      while (i < lines.length && marker.test(at(i))) items.push(at(i++).replace(marker, ""));
      const children = items.map((item, n) => <li key={n}>{inline(item)}</li>);
      blocks.push(
        marker === BULLET ? (
          <ul key={key}>{children}</ul>
        ) : (
          <ol key={key} start={Number(NUMBER.exec(line)?.[1] ?? 1)}>
            {children}
          </ol>
        ),
      );
    } else {
      const para: string[] = [];
      while (
        i < lines.length &&
        at(i).trim() !== "" &&
        !FENCE.test(at(i)) &&
        !HEADING.test(at(i)) &&
        !BULLET.test(at(i)) &&
        !NUMBER.test(at(i))
      ) {
        para.push(at(i++));
      }
      blocks.push(<p key={key}>{inline(para.join("\n"))}</p>);
    }
  }
  return <>{blocks}</>;
}

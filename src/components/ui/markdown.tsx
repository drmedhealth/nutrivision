import { Fragment } from "react";

/**
 * Minimal, safe Markdown renderer for LLM output: headings (##, ###), bullet
 * lists, paragraphs, **bold** and *italic*. Builds React elements directly, so
 * there is no HTML injection surface (no dangerouslySetInnerHTML).
 */
export function Markdown({ text, className }: { text: string; className?: string }) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (key: number) => {
    if (list.length) {
      blocks.push(
        <ul key={`ul-${key}`} className="my-2 list-disc space-y-1 pl-5">
          {list.map((li, i) => (
            <li key={i}>{inline(li)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };

  text.split("\n").forEach((raw, i) => {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    if (bullet) {
      list.push(bullet[1] ?? "");
      return;
    }
    flush(i);
    if (!line.trim()) return;
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1]?.length ?? 2;
      const content = inline(h[2] ?? "");
      if (level <= 2) {
        blocks.push(
          <h3 key={i} className="mt-5 mb-2 text-lg font-semibold tracking-tight text-fg first:mt-0">
            {content}
          </h3>,
        );
      } else {
        blocks.push(
          <h4 key={i} className="mt-3 mb-1 font-semibold text-fg">
            {content}
          </h4>,
        );
      }
      return;
    }
    blocks.push(
      <p key={i} className="my-2">
        {inline(line)}
      </p>,
    );
  });
  flush(-1);

  return <div className={className}>{blocks}</div>;
}

function inline(s: string): React.ReactNode {
  const parts = s.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
      return (
        <strong key={i} className="font-semibold text-fg">
          {p.slice(2, -2)}
        </strong>
      );
    }
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2)
      return <em key={i}>{p.slice(1, -1)}</em>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

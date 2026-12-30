import { createElement, type ReactNode } from "react";

type MarkdownBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "rule" };

function parseBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      blocks.push({
        type: "heading",
        level: heading[1].length,
        text: heading[2],
      });
      index += 1;
      continue;
    }

    if (/^---+$/.test(line)) {
      blocks.push({ type: "rule" });
      index += 1;
      continue;
    }

    const listItem = line.match(/^(-\s+|\d+\.\s+)(.+)$/);
    if (listItem) {
      const ordered = !listItem[1].startsWith("-");
      const items: string[] = [];
      while (index < lines.length) {
        const item = lines[index].trim().match(/^(-\s+|\d+\.\s+)(.+)$/);
        if (!item || !item[1].startsWith("-") !== ordered) break;
        items.push(item[2]);
        index += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paragraph: string[] = [];
    while (index < lines.length) {
      const next = lines[index].trim();
      if (
        !next ||
        /^(#{1,6})\s+/.test(next) ||
        /^---+$/.test(next) ||
        /^(-\s+|\d+\.\s+)/.test(next)
      )
        break;
      paragraph.push(next);
      index += 1;
    }
    blocks.push({ type: "paragraph", text: paragraph.join(" ") });
  }

  return blocks;
}

function safeHref(href: string) {
  return (
    /^(?:https?:|mailto:)/i.test(href) ||
    (href.startsWith("/") && !href.startsWith("//"))
  );
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenPattern = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let cursor = 0;

  let match: RegExpExecArray | null;
  while ((match = tokenPattern.exec(text)) !== null) {
    const index = match.index;
    if (index > cursor) nodes.push(text.slice(cursor, index));
    const token = match[0];

    if (token.startsWith("[")) {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link && safeHref(link[2])) {
        nodes.push(
          <a key={`link-${index}`} href={link[2]}>
            {renderInline(link[1])}
          </a>
        );
      } else {
        nodes.push(link?.[1] ?? token);
      }
    } else if (token.startsWith("**")) {
      nodes.push(
        <strong key={`strong-${index}`}>
          {renderInline(token.slice(2, -2))}
        </strong>
      );
    } else {
      nodes.push(
        <em key={`em-${index}`}>{renderInline(token.slice(1, -1))}</em>
      );
    }
    cursor = index + token.length;
  }

  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export default function PrivacyPolicyMarkdown({
  markdown,
}: {
  markdown: string;
}) {
  return (
    <div className="privacy-markdown">
      {parseBlocks(markdown).map((block, index) => {
        const key = `block-${index}`;
        if (block.type === "heading")
          return createElement(
            `h${block.level}`,
            { key },
            renderInline(block.text)
          );
        if (block.type === "paragraph")
          return <p key={key}>{renderInline(block.text)}</p>;
        if (block.type === "rule") return <hr key={key} />;
        const items = block.items.map((item, itemIndex) => (
          <li key={`${key}-${itemIndex}`}>{renderInline(item)}</li>
        ));
        return block.ordered ? (
          <ol key={key}>{items}</ol>
        ) : (
          <ul key={key}>{items}</ul>
        );
      })}
    </div>
  );
}

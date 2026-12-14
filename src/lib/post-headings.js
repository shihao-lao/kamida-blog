import { Marked } from "marked";

export function getInlineText(tokens) {
  return tokens.map((token) => {
    if (token.tokens) return getInlineText(token.tokens);
    if (token.type === "html") return "";
    if (token.type === "br") return " ";
    return token.text || "";
  }).join("");
}

// Count all heading levels, including duplicate slugs, in the same order as the reader.
export function createHeadingId() {
  const headingCounts = new Map();
  const headingIds = new Set();
  return (text) => {
    const base = text.toLowerCase().replace(/\s+/g, "-")
      .replace(/[^\w\u4e00-\u9fa5-]/g, "") || "section";
    let count = (headingCounts.get(base) || 0) + 1;
    let id = count === 1 ? base : `${base}-${count}`;
    while (headingIds.has(id)) {
      count += 1;
      id = `${base}-${count}`;
    }
    headingCounts.set(base, count);
    headingIds.add(id);
    return id;
  };
}

export function getPostOutline(content) {
  const sections = [];
  const nextId = createHeadingId();
  const markdown = new Marked({
    gfm: true, breaks: true,
    renderer: {
      heading({ tokens, depth }) {
        const title = getInlineText(tokens);
        const id = nextId(title);
        if (depth === 2 && title.trim()) sections.push({ id, title });
        return "";
      },
    },
  });
  markdown.parse(content);
  return sections;
}

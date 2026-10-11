import { Marked } from "marked";
import hljs from "highlight.js";
import sanitizeHtml from "sanitize-html";

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function getInlineText(tokens) {
  return tokens.map((token) => {
    if (token.tokens) return getInlineText(token.tokens);
    if (token.type === "html") return "";
    if (token.type === "br") return " ";
    return token.text || "";
  }).join("");
}

export function renderMarkdown(content) {
  const headingCounts = new Map();
  const headingIds = new Set();
  const markdown = new Marked({
    gfm: true, breaks: true,
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const base = getInlineText(tokens).toLowerCase().replace(/\s+/g, "-")
          .replace(/[^\w\u4e00-\u9fa5-]/g, "") || "section";
        let count = (headingCounts.get(base) || 0) + 1;
        let id = count === 1 ? base : `${base}-${count}`;
        while (headingIds.has(id)) {
          count += 1;
          id = `${base}-${count}`;
        }
        headingCounts.set(base, count);
        headingIds.add(id);
        const content = /<a(?:\s|>)/i.test(html)
          ? `${html}<a href="#${id}" title="定位此节" aria-label="定位此节" class="ml-2 no-underline hover:underline">#</a>`
          : `<a href="#${id}" class="no-underline hover:underline">${html}</a>`;
        return `<h${depth} id="${id}" class="scroll-mt-24 relative group">${content}</h${depth}>`;
      },
      code({ text, lang }) {
        const language = lang?.split(/\s+/)[0];
        const validLang = language && hljs.getLanguage(language) ? language : "plaintext";
        let highlighted;
        try { highlighted = hljs.highlight(text, { language: validLang }).value; }
        catch { highlighted = escapeHtml(text); }
        return `<pre class="article-code overflow-x-auto text-base"><code class="language-${escapeHtml(validLang)}">${highlighted}</code></pre>`;
      },
      link({ href, title, tokens }) {
        return `<a href="${escapeHtml(href)}"${title ? ` title="${escapeHtml(title)}"` : ""} rel="noopener noreferrer" class="article-link hover:underline">${this.parser.parseInline(tokens)}</a>`;
      },
    },
  });
  return sanitizeHtml(markdown.parse(content), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img"],
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      "*": ["class"],
      a: ["href", "name", "target", "title", "rel", "class", "aria-label"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((depth) => [`h${depth}`, ["id", "class"]])),
    },
  });
}

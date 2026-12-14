import { Marked } from "marked";
import hljs from "highlight.js";
import sanitizeHtml from "sanitize-html";
import { createHeadingId, getInlineText } from "./post-headings.js";

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

export function renderMarkdown(content) {
  const nextId = createHeadingId();
  const markdown = new Marked({
    gfm: true, breaks: true,
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const id = nextId(getInlineText(tokens));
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

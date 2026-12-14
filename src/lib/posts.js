import fs from "node:fs";
import path from "node:path";
import { parseDocument } from "yaml";
import { Lexer } from "marked";
import { getPostOutline } from "./post-headings.js";

const postsDirectory = path.join(process.cwd(), "src/posts");

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeDate(value, field = "date") {
  const input = value instanceof Date ? value.toISOString().slice(0, 10) : value;
  const match = typeof input === "string" && /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(input);
  if (!match) throw new Error(`${field} 必须是 YYYY-MM-DD 格式的日期`);
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 1000 || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error(`${field} 不是有效日期`);
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function normalizeTags(value = []) {
  const tags = typeof value === "string" ? value.split(/[,，]/) : value;
  if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== "string")) throw new Error("tags 必须是字符串数组");
  return [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))];
}

function getExcerpt(content) {
  return Lexer.lex(content).filter((token) => token.type === "paragraph")
    .map((token) => token.text.replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/<[^>]*>/g, "")
      .replace(/[`*_~]/g, "").replace(/\s+/g, " ").trim().slice(0, 160))
    .find(Boolean) || "";
}

export function parsePost(fileContents, slug) {
  if (!slugPattern.test(slug)) throw new Error(`无效的文章文件名：${slug}`);
  const source = fileContents.replace(/^\uFEFF/, "");
  const frontmatter = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(source);
  if (!frontmatter) throw new Error(`${slug}: 缺少 YAML frontmatter`);
  const document = parseDocument(frontmatter[1], { stringKeys: true });
  if (document.errors.length) throw new Error(`${slug}: YAML 格式错误（${document.errors[0].message}）`);
  const data = document.toJS({ maxAliasCount: 50 });
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(`${slug}: frontmatter 必须是对象`);
  const content = source.slice(frontmatter[0].length);
  return normalizePost(data, slug, content);
}

export function normalizePost(data, slug, content = data.content ?? "") {
  if (typeof slug !== "string" || !slugPattern.test(slug)) throw new Error(`无效的文章 slug：${slug}`);
  if (typeof content !== "string") throw new Error(`${slug}: content 必须是字符串`);
  if (typeof data.title !== "string" || !data.title.trim()) throw new Error(`${slug}: 缺少 title`);
  if (data.category !== undefined && (typeof data.category !== "string" || !data.category.trim())) throw new Error(`${slug}: category 必须是非空字符串`);
  if (data.excerpt !== undefined && typeof data.excerpt !== "string") throw new Error(`${slug}: excerpt 必须是字符串`);
  if (data.draft !== undefined && typeof data.draft !== "boolean") throw new Error(`${slug}: draft 必须是布尔值`);
  const date = normalizeDate(data.date, `${slug}: date`);
  const updated = data.updated === undefined ? date : normalizeDate(data.updated, `${slug}: updated`);
  if (updated < date) throw new Error(`${slug}: updated 不能早于 date`);
  return {
    slug, title: data.title.trim(), date, updated,
    category: data.category?.trim() || "未分类",
    tags: normalizeTags(data.tags ?? data.tag ?? []),
    excerpt: data.excerpt?.trim() || getExcerpt(content) || data.title.trim(),
    draft: data.draft ?? false, content,
  };
}

export function getPost(slug, { includeDrafts = false } = {}) {
  if (typeof slug !== "string" || !slugPattern.test(slug)) return null;
  const filePath = path.join(postsDirectory, `${slug}.md`);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return null;
  const post = parsePost(fs.readFileSync(filePath, "utf8"), slug);
  return post.draft && !includeDrafts ? null : post;
}

export function getAllPosts({ includeDrafts = false, includeOutline = false } = {}) {
  return fs.readdirSync(postsDirectory, { withFileTypes: true })
    .filter((file) => file.isFile() && file.name.endsWith(".md"))
    .map((file) => getPost(file.name.slice(0, -3), { includeDrafts }))
    .filter(Boolean).map(({ content, ...post }) => includeOutline
      ? { ...post, sections: getPostOutline(content) }
      : post)
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

// All public readers use the same Markdown repository.
export const getPublishedPosts = getAllPosts;
export const getPostBySlug = getPost;

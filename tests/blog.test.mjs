import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { getAllPosts, getPost, getPostBySlug, getPublishedPosts, normalizeDate, normalizeTags, parsePost } from "../src/lib/posts.js";
import { renderMarkdown } from "../src/lib/markdown.js";
import { getSavedSummary, getSummaryHash, parseSummary, getSummaryMessages } from "../src/lib/summary.js";
import { getPostMetadata } from "../src/lib/site.js";
import http from "../src/utils/http.js";

test("日期补零并拒绝不存在的日期", () => {
  assert.equal(normalizeDate("2026-2-8"), "2026-02-08");
  assert.equal(normalizeDate("2024-2-29"), "2024-02-29");
  for (const value of ["2026-2-29", "2026-13-1", "2026-1-0", "invalid"]) assert.throws(() => normalizeDate(value));
});

test("旧标签字符串和数组统一为去重的标签数组", () => {
  assert.deepEqual(normalizeTags("React, TypeScript，React"), ["React", "TypeScript"]);
  assert.deepEqual(normalizeTags([" React ", "", "React"]), ["React"]);
  assert.throws(() => normalizeTags(["React", {}]));
});

test("缺少元数据和错误类型会在发布前报错", () => {
  assert.throws(() => parsePost('---\ndate: "2026-02-08"\n---\n正文', "example"));
  assert.throws(() => parsePost('---\ntitle: Test\ndate: "2026-02-08"\ndraft: "false"\n---\n正文', "example"));
  const post = parsePost('---\ntitle: Test\ndate: "2026-02-08"\n---\n# Test\n\n正文 **内容**。', "example");
  assert.equal(post.excerpt, "正文 内容。");
  assert.equal(post.category, "未分类");
});

test("元数据兼容 BOM、CRLF 和多行摘要，拒绝重复 YAML 字段", () => {
  const post = parsePost('\uFEFF---\r\ntitle: Test\r\ndate: 2026-10-11\r\nexcerpt: >-\r\n  第一行\r\n  第二行\r\n---\r\n正文', "example");
  assert.equal(post.excerpt, "第一行 第二行");
  assert.equal(post.content, "正文");
  assert.throws(() => parsePost('---\ntitle: First\ntitle: Second\ndate: "2026-10-11"\n---\n正文', "example"), /YAML 格式错误/);
});

test("自动摘要跳过标题、分隔线、目录列表、代码块和纯图片段落", () => {
  const post = parsePost('---\ntitle: Test\ndate: "2026-10-11"\n---\n# Test\n\n---\n\n- [目录](#正文)\n\n```js\nconst x = 1;\n```\n\n![图片](/image.jpg)\n\n这是 **正文**。', "example");
  assert.equal(post.excerpt, "这是 正文。");
});

test("仅读取 Markdown 文件、隐藏草稿、阻止越界 slug 并按日期排序", async (context) => {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), "kamida-posts-"));
  context.after(() => fs.rmSync(fixtureRoot, { recursive: true, force: true }));
  const directory = path.join(fixtureRoot, "src/posts");
  fs.mkdirSync(directory, { recursive: true });
  for (const [slug, date, draft] of [["older", "2026-2-1", false], ["newer", "2026-02-08", false], ["draft", "2026-02-09", true]]) {
    fs.writeFileSync(path.join(directory, `${slug}.md`), `---\ntitle: ${slug}\ndate: "${date}"\ndraft: ${draft}\n---\n正文`);
  }
  fs.writeFileSync(path.join(directory, "notes.txt"), "不是文章");
  fs.mkdirSync(path.join(directory, "folder.md"));
  const previousDirectory = process.cwd();
  const moduleUrl = new URL("../src/lib/posts.js", import.meta.url);
  moduleUrl.searchParams.set("fixture", fixtureRoot);
  let repository;
  try {
    process.chdir(fixtureRoot);
    repository = await import(moduleUrl.href);
  } finally {
    process.chdir(previousDirectory);
  }
  assert.deepEqual(repository.getAllPosts().map((post) => post.slug), ["newer", "older"]);
  assert.equal(repository.getPost("draft"), null);
  assert.equal(repository.getPost("../draft"), null);
  assert.equal(repository.getPost("draft", { includeDrafts: true }).draft, true);
  const remotePosts = [
    { slug: "older", title: "数据库旧副本", date: "2026-02-10", content: "旧正文" },
    { slug: "draft", title: "数据库发布副本", date: "2026-02-10", content: "旧正文" },
    { slug: "remote", title: "数据库独有文章", date: "2026-2-7", tag: "React，JavaScript,React", content: "远程正文" },
    { slug: "remote-draft", title: "数据库草稿", date: "2026-02-11", draft: true, content: "草稿" },
  ];
  const merged = await repository.getPublishedPosts({ readPosts: async () => remotePosts });
  assert.deepEqual(merged.map((post) => post.slug), ["newer", "remote", "older"]);
  assert.equal(merged.find((post) => post.slug === "older").title, "older");
  assert.deepEqual(merged.find((post) => post.slug === "remote").tags, ["React", "JavaScript"]);
  assert.equal(merged.find((post) => post.slug === "remote").updated, "2026-02-07");
  const mustNotReadDatabase = async () => { throw new Error("本地文章不应读取数据库"); };
  assert.equal((await repository.getPostBySlug("older", { findPost: mustNotReadDatabase })).title, "older");
  assert.equal(await repository.getPostBySlug("draft", { findPost: mustNotReadDatabase }), null);
  assert.equal(await repository.getPostBySlug("../older", { findPost: mustNotReadDatabase }), null);
  assert.equal((await repository.getPostBySlug("remote", { findPost: async () => remotePosts[2] })).content, "远程正文");
  assert.equal(await repository.getPostBySlug("remote-draft", { findPost: async () => remotePosts[3] }), null);
});

test("未配置数据库时本地文章仍可通过合并后的接口访问", async () => {
  const previousUri = process.env.MONGODB_URI;
  delete process.env.MONGODB_URI;
  try {
    assert.deepEqual(await getPublishedPosts(), getAllPosts());
    const slug = getAllPosts()[0].slug;
    assert.deepEqual(await getPostBySlug(slug), getPost(slug));
    assert.equal(await getPostBySlug("missing-remote-post"), null);
    assert.deepEqual(await getPublishedPosts({ readPosts: async () => { throw new Error("模拟数据库不可用"); } }), getAllPosts());
  } finally {
    if (previousUri !== undefined) process.env.MONGODB_URI = previousUri;
  }
});

test("当前所有文章可解析且日期按降序排列", () => {
  const posts = getAllPosts();
  assert.ok(posts.length > 0);
  for (const [index, post] of posts.entries()) {
    assert.ok(Array.isArray(post.tags));
    assert.match(post.date, /^\d{4}-\d{2}-\d{2}$/);
    if (index > 0) assert.ok(posts[index - 1].date >= post.date);
  }
});

test("标题和链接保留行内代码与加粗", () => {
  const html = renderMarkdown('## **标题** 与 `code`\n\n[**链接**](https://example.com "title")');
  assert.match(html, /<strong>标题<\/strong>/);
  assert.match(html, /<code>code<\/code>/);
  assert.match(html, /<strong>链接<\/strong>/);
});

test("含链接的标题保留外链，并提供有名称的独立定位链接", () => {
  const html = renderMarkdown('## [**React**](https://react.dev) 与 `Node`');
  assert.match(html, /id="react-与-node"/);
  assert.match(html, /href="https:\/\/react.dev"[^>]*><strong>React<\/strong><\/a>/);
  assert.match(html, /href="#react-与-node"[^>]*aria-label="定位此节"[^>]*>#<\/a>/);
  assert.doesNotMatch(html, /<a\b[^>]*>\s*<\/a>/);
  assert.equal((html.match(/<a\b/g) || []).length, 2);
});

test("重复标题和带后缀的标题不会生成重复 ID，跨文章互不影响", () => {
  const markdown = "## foo\n\n## foo-2\n\n## foo\n\n## foo";
  const ids = [...renderMarkdown(markdown).matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, 4);
  assert.match(renderMarkdown("## foo"), /id="foo"/);
});

test("HTML 渲染去除脚本、事件属性和危险链接，代码只作为文本", () => {
  const html = renderMarkdown('<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">\n\n[链接](javascript:alert(1))\n\n```unknown\n<script>alert(1)</script>\n```');
  assert.doesNotMatch(html, /<script|onerror=|href="javascript:/);
  assert.match(html, /&lt;script&gt;/);
});

test("总结结构严格校验，不把无效 JSON 展示给读者", () => {
  const valid = { summary: "摘要", highlights: ["要点"], tags: ["React"] };
  assert.deepEqual(parseSummary(`\x60\x60\x60json\n${JSON.stringify(valid)}\n\x60\x60\x60`), valid);
  assert.throws(() => parseSummary("模型未返回 JSON"));
  assert.throws(() => parseSummary(JSON.stringify({ ...valid, tags: [{}] })));
  assert.throws(() => getSummaryMessages("x".repeat(30001), "长文"));
});

test("正文或标题变化后总结缓存失效，无效缓存回退", () => {
  const post = { slug: "example", title: "标题", content: "正文" };
  const summary = { summary: "摘要", highlights: ["要点"], tags: ["React"] };
  const cache = { example: { hash: getSummaryHash(post), ...summary } };
  assert.deepEqual(getSavedSummary(post, cache), summary);
  assert.equal(getSavedSummary({ ...post, content: "新正文" }, cache), null);
  assert.equal(getSavedSummary({ ...post, title: "新标题" }, cache), null);
  assert.equal(getSavedSummary(post, { example: { hash: getSummaryHash(post) } }), null);
  for (const invalidCache of [null, undefined, [], "invalid", 42]) {
    assert.equal(getSavedSummary(post, invalidCache), null);
  }
});

test("文章 metadata 使用自己的标题、摘要、规范链接与发布日期", () => {
  const post = getPost(getAllPosts()[0].slug);
  const metadata = getPostMetadata(post);
  assert.equal(metadata.title, post.title);
  assert.equal(metadata.description, post.excerpt);
  assert.ok(metadata.alternates.canonical.endsWith(`/posts/${post.slug}`));
  assert.equal(metadata.openGraph.publishedTime, `${post.date}T00:00:00+08:00`);
});

test("AI 请求始终使用服务端密钥，覆盖外部传入的鉴权信息", async (context) => {
  const previous = process.env.CHATANYWHERE_API_KEY;
  process.env.CHATANYWHERE_API_KEY = "test-server-key";
  context.after(() => {
    if (previous === undefined) delete process.env.CHATANYWHERE_API_KEY;
    else process.env.CHATANYWHERE_API_KEY = previous;
  });
  await http.post("/v1/chat/completions", {}, {
    headers: { Authorization: "Bearer visitor-token" },
    adapter: async (config) => {
      assert.equal(config.headers.Authorization, "Bearer test-server-key");
      return { data: {}, status: 200, statusText: "OK", headers: {}, config };
    },
  });
  delete process.env.CHATANYWHERE_API_KEY;
  await assert.rejects(http.post("/v1/chat/completions", {}, { adapter: async () => { throw new Error("不应该发送请求"); } }), /AI 服务未配置/);
});

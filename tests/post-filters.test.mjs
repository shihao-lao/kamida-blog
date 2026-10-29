import assert from "node:assert/strict";
import { test } from "node:test";
import { filterPosts, getPostFacets, postFilterHref } from "../src/lib/post-filters.js";

const posts = [
  { slug: "react", title: "React 组件类型", excerpt: "children 与插槽", category: "前端", tags: ["React", "TypeScript"] },
  { slug: "scope", title: "变量作用域", excerpt: "let 与 const", category: "JavaScript", tags: ["JavaScript"] },
  { slug: "this", title: "this 调用", excerpt: "方法调用与 bind", category: "JavaScript", tags: ["JavaScript", "this"] },
  { slug: "bind", title: "bind 实现", excerpt: "参数与返回值", category: "JavaScript", tags: ["JavaScript", "this"] },
  { slug: "git", title: "Git 协作", excerpt: "分支管理", category: "开发工具", tags: ["Git"] },
];

test("分类、标签和关键词组合查找，支持中文与不区分大小写的多个关键词", () => {
  assert.equal(filterPosts(posts).length, 5);
  assert.equal(filterPosts(posts, { category: "JavaScript" }).length, 3);
  assert.deepEqual(filterPosts(posts, { q: "react 类型", category: "前端", tag: "TypeScript" }).map((post) => post.slug), ["react"]);
  assert.deepEqual(filterPosts(posts, { q: "  ＲＥＡＣＴ   类型  " }).map((post) => post.slug), ["react"]);
  assert.deepEqual(filterPosts(posts, { category: "不存在" }), []);
  assert.deepEqual(filterPosts(posts, { category: "JavaScript", tag: "React" }), []);
  assert.deepEqual(filterPosts(posts, { q: "<script>" }), []);
});

test("分类统计与筛选链接来自文章元数据，特殊字符不会破坏链接", () => {
  const { categories, tags } = getPostFacets(posts);
  assert.equal(categories.reduce((sum, item) => sum + item.count, 0), 5);
  assert.equal(tags.find((item) => item.name === "this").count, 2);
  const filters = { q: "React & 类型#", category: "前端", tag: "TypeScript" };
  const url = new URL(postFilterHref(filters), "http://localhost");
  for (const [key, value] of Object.entries(filters)) assert.equal(url.searchParams.get(key), value);
  assert.equal(postFilterHref({}), "/");
});

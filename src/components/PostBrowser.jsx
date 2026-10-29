"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { filterPosts, getPostFacets, postFilterHref } from "@/lib/post-filters";

function navigate(event, href) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  window.history.pushState(null, "", href);
}

function FilterLink({ filters, children, ...props }) {
  const href = postFilterHref(filters);
  return <a href={href} onClick={(event) => navigate(event, href)} {...props}>{children}</a>;
}

function PostResults({ posts, filters = {} }) {
  const { categories } = getPostFacets(posts);
  return categories.map(({ name }) => (
    <section key={name} className="mb-10" aria-label={`${name}文章`}>
      <div className="flex items-center gap-3 mb-4">
        <h3 className="text-xl font-bold">{name}</h3>
        <span className="text-sm" style={{ color: "var(--text-secondary)" }}>{posts.filter((post) => post.category === name).length} 篇</span>
        <div className="h-px flex-1" style={{ background: "var(--border-primary)" }} />
      </div>
      <div className="space-y-5">
        {posts.filter((post) => post.category === name).map((post) => (
          <article key={post.slug} className="rounded-xl p-5 post-card" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-primary)" }}>
            <h4 className="text-xl md:text-2xl font-bold mb-3" style={{ color: "var(--brand-primary)" }}>
              <Link className="hover:underline" href={`/posts/${post.slug}`}>{post.title}</Link>
            </h4>
            <time className="text-sm" style={{ color: "var(--text-secondary)" }} dateTime={post.date}>{post.date}</time>
            <div className="flex flex-wrap gap-2 my-3" aria-label="文章标签">
              {post.tags.map((tag) => (
                <FilterLink key={tag} filters={{ ...filters, tag }} className="post-tag" aria-label={`筛选标签：${tag}`}>{tag}</FilterLink>
              ))}
            </div>
            <p className="line-clamp-2 leading-7" style={{ color: "var(--text-secondary)" }}>{post.excerpt}</p>
            <Link className="inline-block mt-3 text-sm hover:underline" style={{ color: "var(--brand-primary)" }} href={`/posts/${post.slug}`} aria-label={`阅读：${post.title}`}>阅读全文 →</Link>
          </article>
        ))}
      </div>
    </section>
  ));
}

function SearchablePosts({ posts }) {
  const params = useSearchParams();
  const filters = { q: params.get("q") ?? "", category: params.get("category") ?? "", tag: params.get("tag") ?? "" };
  const { categories, tags } = getPostFacets(posts);
  const results = filterPosts(posts, filters);
  const filtered = Boolean(filters.q || filters.category || filters.tag);

  function changeFilter(key, value) {
    // Read the current URL so rapid input and combined filters cannot overwrite each other.
    const current = new URLSearchParams(window.location.search);
    if (value) current.set(key, value); else current.delete(key);
    const href = current.size ? `/?${current}` : "/";
    window.history[key === "q" ? "replaceState" : "pushState"](null, "", href);
  }

  return (
    <>
      <div className="post-filter-panel p-5 md:p-6 mb-8">
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <h2 id="article-browser-title" className="text-xl font-bold">文章分类与查找</h2>
          <span className="text-sm whitespace-nowrap" style={{ color: "var(--text-secondary)" }}>共 {posts.length} 篇</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 min-w-0">
            <label htmlFor="post-search" className="block text-sm font-medium mb-2">搜索文章</label>
            <input id="post-search" type="search" maxLength={120} value={filters.q} onChange={(event) => changeFilter("q", event.target.value)} placeholder="搜索标题、摘要或标签…" aria-describedby="post-search-hint" className="post-filter-input w-full" />
          </div>
          <div className="sm:w-44">
            <label htmlFor="post-tag" className="block text-sm font-medium mb-2">按标签筛选</label>
            <select id="post-tag" value={filters.tag} onChange={(event) => changeFilter("tag", event.target.value)} className="post-filter-input w-full">
              <option value="">全部标签</option>
              {filters.tag && !tags.some(({ name }) => name === filters.tag) && <option value={filters.tag}>{filters.tag}（无此标签）</option>}
              {tags.map(({ name, count }) => <option key={name} value={name}>{name}（{count}）</option>)}
            </select>
          </div>
        </div>
        <p id="post-search-hint" className="text-xs mt-2 mb-5" style={{ color: "var(--text-secondary)" }}>支持多个关键词，用空格分隔；可与分类和标签组合查找。</p>
        <nav aria-label="文章分类" className="flex flex-wrap gap-2">
          <FilterLink filters={{ ...filters, category: "", tag: "" }} className="post-category" aria-current={!filters.category ? "true" : undefined}>全部文章 <span>{posts.length}</span></FilterLink>
          {categories.map(({ name, count }) => (
            <FilterLink key={name} filters={{ ...filters, category: name, tag: "" }} className="post-category" aria-current={filters.category === name ? "true" : undefined}>{name} <span>{count}</span></FilterLink>
          ))}
        </nav>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <p role="status" aria-live="polite" aria-atomic="true" className="text-sm" style={{ color: "var(--text-secondary)" }}>
          {filtered ? `找到 ${results.length} 篇文章` : `全部 ${results.length} 篇文章`}
          {filters.category && ` · ${filters.category}`}{filters.tag && ` · #${filters.tag}`}
        </p>
        {filtered && <FilterLink filters={{}} className="text-sm hover:underline" style={{ color: "var(--brand-primary)" }}>清除全部筛选</FilterLink>}
      </div>
      {results.length ? <PostResults posts={results} filters={filters} /> : (
        <div className="post-filter-panel text-center px-5 py-14">
          <h3 className="text-lg font-semibold mb-2">{posts.length ? "没有找到匹配的文章" : "暂无文章"}</h3>
          <p className="text-sm mb-5" style={{ color: "var(--text-secondary)" }}>{posts.length ? "试试更短的关键词，或清除分类和标签限制。" : "新的内容正在准备中，敬请期待。"}</p>
          {filtered && <FilterLink filters={{}} className="post-category">查看全部文章</FilterLink>}
        </div>
      )}
    </>
  );
}

export default function PostBrowser({ posts }) {
  return <Suspense fallback={<><h2 className="text-xl font-bold mb-5">全部文章</h2><PostResults posts={posts} /></>}><SearchablePosts posts={posts} /></Suspense>;
}

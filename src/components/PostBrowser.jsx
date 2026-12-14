"use client";

import { Suspense } from "react";
import { ChevronDown, Search, Tags } from "lucide-react";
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

const covers = [
  "agent-authorization", "local-ai-assistant-deployment", "modern-frontend-performance-optimization",
  "react-node", "ssr-csr-seo", "git-use",
  "let-var-const", "js-this", "call-apply-bind",
];

function PostResults({ posts, filters = {} }) {
  return (
    <div className="post-grid">
      {posts.map((post) => {
        const cover = covers.indexOf(post.slug);
        const position = `${(cover % 3) * 50}% ${Math.floor(cover / 3) * 50}%`;
        return (
          <article key={post.slug}>
            <Link href={`/posts/${post.slug}`} className="post-link">
              <div className="cover">
                {cover >= 0 ? <div style={{ backgroundPosition: position }} /> : <div className="cover-default" />}
              </div>
              <div className="post-byline">
                <span>{post.category}</span>
                <time dateTime={post.date}>{post.date}</time>
              </div>
              <h3>{post.title}</h3>
              <p className="line-clamp-2">{post.excerpt}</p>
            </Link>
            <div className="post-topics" aria-label="文章标签">
              {post.tags.map((tag) => (
                <FilterLink key={tag} filters={{ ...filters, tag }} aria-label={`筛选标签：${tag}`}>#{tag}</FilterLink>
              ))}
            </div>
          </article>
        );
      })}
    </div>
  );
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
      <div className="article-tools">
        <h2 id="article-browser-title">最新文章</h2>
        <nav aria-label="文章分类">
          <FilterLink filters={{ ...filters, category: "", tag: "" }} aria-current={!filters.category ? "true" : undefined}>全部</FilterLink>
          {categories.map(({ name, count }) => (
            <FilterLink key={name} filters={{ ...filters, category: name, tag: "" }}
              aria-current={filters.category === name ? "true" : undefined} title={`${name} · ${count} 篇`}>
              {name}
            </FilterLink>
          ))}
        </nav>
        <label className="article-search">
          <Search size={17} aria-hidden />
          <span className="sr-only">搜索文章</span>
          <input id="post-search" type="search" maxLength={120} value={filters.q}
            onChange={(event) => changeFilter("q", event.target.value)} placeholder="搜索文章…" aria-describedby="post-search-hint" />
        </label>
        <span id="post-search-hint" className="sr-only">支持多个关键词，用空格分隔，可与分类和标签组合查找。</span>
        <label className="article-select">
          <Tags size={16} aria-hidden />
          <span className="sr-only">按标签筛选</span>
          <select id="post-tag" value={filters.tag} onChange={(event) => changeFilter("tag", event.target.value)}>
            <option value="">全部标签</option>
            {filters.tag && !tags.some(({ name }) => name === filters.tag) && <option value={filters.tag}>{filters.tag}（无此标签）</option>}
            {tags.map(({ name, count }) => <option key={name} value={name}>{name}（{count}）</option>)}
          </select>
          <ChevronDown size={14} aria-hidden />
        </label>
      </div>
      <div className={filtered ? "filter-status" : "sr-only"}>
        <p role="status" aria-live="polite" aria-atomic="true">
          {filtered ? `找到 ${results.length} 篇文章` : `全部 ${results.length} 篇文章`}
          {filters.category && ` · ${filters.category}`}{filters.tag && ` · #${filters.tag}`}
        </p>
        {filtered && <FilterLink filters={{}}>清除全部筛选</FilterLink>}
      </div>
      {results.length ? <PostResults posts={results} filters={filters} /> : (
        <div className="text-center px-5 py-14">
          <h3 className="text-lg font-semibold mb-2">{posts.length ? "没有找到匹配的文章" : "暂无文章"}</h3>
          <p>{posts.length ? "试试更短的关键词，或清除分类和标签限制。" : "新的内容正在准备中，敬请期待。"}</p>
        </div>
      )}
    </>
  );
}

export default function PostBrowser({ posts }) {
  const fallback = (
    <>
      <div className="article-tools"><h2 id="article-browser-title">最新文章</h2></div>
      <PostResults posts={posts} />
    </>
  );
  return <Suspense fallback={fallback}><SearchablePosts posts={posts} /></Suspense>;
}

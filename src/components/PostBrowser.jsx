"use client";

import { Suspense } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, List, ListTree, Orbit, Pointer, Search, Tags } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { filterPosts, getPostFacets, postFilterHref } from "@/lib/post-filters";

function navigate(event, href) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  window.history.pushState(null, "", href);
}

function FilterLink({ filters, children, ...props }) {
  const href = `${postFilterHref(filters)}#articles`;
  return <a href={href} onClick={(event) => navigate(event, href)} {...props}>{children}</a>;
}

// The sprite and short map labels share the order of the original cover sheet.
const covers = [
  ["agent-authorization", "Agent 鉴权"], ["local-ai-assistant-deployment", "本地 AI 助手"],
  ["modern-frontend-performance-optimization", "Web Vitals"], ["react-node", "React 类型"],
  ["ssr-csr-seo", "渲染与 SEO"], ["git-use", "Git 团队协作"],
  ["let-var-const", "变量作用域"], ["js-this", "this 指向"], ["call-apply-bind", "函数绑定"],
];

function Cover({ slug }) {
  const index = covers.findIndex(([id]) => id === slug);
  const position = `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%`;
  return (
    <span className="cover" aria-hidden="true">
      {index >= 0 ? <span style={{ backgroundPosition: position }} /> : <span className="cover-default" />}
    </span>
  );
}

function Topics({ post, filters }) {
  return (
    <div className="post-topics" aria-label="文章标签">
      {post.tags.map(tag => (
        <FilterLink key={tag} filters={{ ...filters, tag }} aria-label={`筛选标签：${tag}`}>#{tag}</FilterLink>
      ))}
    </div>
  );
}

function PostIndex({ posts, filters }) {
  return (
    <div className="post-index">
      {posts.map(post => (
        <article key={post.slug}>
          <Link href={`/posts/${post.slug}`}>
            <Cover slug={post.slug} />
            <div>
              <div className="post-byline"><time dateTime={post.date}>{post.date}</time>{post.category}</div>
              <h3>{post.title}</h3>
              <p>{post.excerpt}</p>
            </div>
            <ArrowUpRight size={20} aria-hidden />
          </Link>
          <Topics post={post} filters={filters} />
        </article>
      ))}
    </div>
  );
}

function PostPreview({ post, filters }) {
  const href = `/posts/${post.slug}`;
  return (
    <article className="post-preview" id="post-preview">
      <div className="preview-art"><Cover slug={post.slug} /></div>
      <div className="preview-copy">
        <div className="post-byline"><span>{post.category}</span><time dateTime={post.date}>{post.date}</time></div>
        <h3 aria-live="polite" aria-atomic="true"><Link href={href}>{post.title}</Link></h3>
        <p>{post.excerpt}</p>
        <Topics post={post} filters={filters} />
        <div className="preview-actions">
          <Link className="open-post" href={href}>阅读全文 <ArrowRight size={17} aria-hidden /></Link>
          {post.sections.length > 0 && (
            <details key={post.slug}>
              <summary><ListTree size={17} aria-hidden />章节跳转 <ChevronDown size={15} aria-hidden /></summary>
              <nav aria-label="文章章节">
                {post.sections.map(section => (
                  <Link key={section.id} href={`${href}#${section.id}`}>{section.title}</Link>
                ))}
              </nav>
            </details>
          )}
        </div>
      </div>
    </article>
  );
}

// Each orbit is a quadratic curve. Use the same equation for the SVG and HTML
// so the buttons stay exactly on the line at every aspect ratio.
function OrbitRow({ row, active, onPick }) {
  const { posts, color } = row;
  const inverted = color % 2 === 1;
  const path = inverted ? "M0 18 Q300 74 600 18" : "M0 62 Q300 6 600 62";
  const selected = posts.includes(active);
  return (
    <div className="orbit-row" data-route={color} role="group" aria-label={posts[0].category}>
      <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="orbit-haze" d={path} />
        <path d={path} />
        {selected && <path key={active.slug} className="orbit-comet" pathLength="100" d={path} />}
      </svg>
      {posts.map((post, index) => {
        const x = (index + .5) / posts.length;
        const bend = 28 * (2 * x - 1) ** 2;
        const y = inverted ? 46 - bend : 34 + bend;
        const label = covers.find(([slug]) => slug === post.slug)?.[1] || post.title;
        return (
          <button key={post.slug} type="button" className="map-stop"
            style={{ left: `${x * 100}%`, top: `${y}%` }}
            title={post.title} aria-label={`预览：${post.title}`} aria-pressed={post === active}
            aria-controls="post-preview" onClick={() => onPick(post)}>
            <span className="planet"><Cover slug={post.slug} /></span>
            <span className="map-label">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

function PostMap({ posts, categories, filters, slug, onPick }) {
  const active = posts.find(post => post.slug === slug) || posts[0];
  const rows = [];
  categories.forEach(({ name }, index) => {
    const group = posts.filter(post => post.category === name);
    for (let i = 0; i < group.length; i += 3) {
      rows.push({ color: index % 3, posts: group.slice(i, i + 3) });
    }
  });

  function move(event) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const chart = event.currentTarget;
    const row = event.target.closest(".orbit-row");
    const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
    const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
    const items = Array.from(chart.querySelectorAll(vertical ? ".orbit-row" : "button"));
    const index = items.indexOf(vertical ? row : event.target);
    let next = items[(index + (forward ? 1 : -1) + items.length) % items.length];
    if (vertical) {
      const column = Array.from(row.querySelectorAll("button")).indexOf(event.target);
      const stops = next.querySelectorAll("button");
      next = stops[Math.min(column, stops.length - 1)];
    }
    next.focus();
    next.click();
  }

  return (
    <div className="post-atlas">
      {posts.length > 1 && (
        <div className="night-sky">
          <div className="orbit-chart" onKeyDown={move}>
            {rows.map(row => (
              <OrbitRow row={row} key={row.posts[0].slug} active={active} onPick={onPick} />
            ))}
          </div>
          <div className="map-legend">
            <Pointer size={15} aria-hidden /> 点选星球预览文章
            <span>{posts.length} 篇</span>
          </div>
        </div>
      )}
      <PostPreview post={active} filters={filters} />
    </div>
  );
}

function SearchablePosts({ posts }) {
  const params = useSearchParams();
  const indexView = params.get("view") === "index";
  const filters = {
    q: params.get("q") ?? "", category: params.get("category") ?? "",
    tag: params.get("tag") ?? "", view: indexView ? "index" : "",
  };
  const { categories, tags } = getPostFacets(posts);
  const results = filterPosts(posts, filters);
  const filtered = Boolean(filters.q || filters.category || filters.tag);

  function updateBrowser(key, value) {
    // Read the current URL so rapid input and combined filters cannot overwrite each other.
    const current = new URLSearchParams(window.location.search);
    if (value) current.set(key, value); else current.delete(key);
    const href = current.size ? `/?${current}#articles` : "/#articles";
    // Keep Back useful after trying several planets or typing a search.
    window.history[key === "tag" ? "pushState" : "replaceState"](null, "", href);
  }

  function preview(post) {
    updateBrowser("article", post.slug);
    if (window.innerWidth <= 880) {
      document.querySelector("#post-preview h3")?.scrollIntoView({ block: "nearest" });
    }
  }

  return (
    <>
      <div className="article-tools">
        <h2 id="article-browser-title">技术文章</h2>
        <div className="article-views" role="group" aria-label="文章视图">
          <button type="button" aria-pressed={!indexView} onClick={() => updateBrowser("view", "")}><Orbit size={16} />星图</button>
          <button type="button" aria-pressed={indexView} onClick={() => updateBrowser("view", "index")}><List size={16} />目录</button>
        </div>
        <nav aria-label="文章分类">
          <FilterLink filters={{ ...filters, category: "", tag: "" }} aria-current={!filters.category ? "true" : undefined}>全部</FilterLink>
          {categories.map(({ name, count }, index) => (
            <FilterLink key={name} data-route={index % 3} filters={{ ...filters, category: name, tag: "" }}
              aria-current={filters.category === name ? "true" : undefined} title={`${name} · ${count} 篇`}>
              {name}
            </FilterLink>
          ))}
        </nav>
        <label className="article-search">
          <Search size={17} aria-hidden />
          <span className="sr-only">搜索文章</span>
          <input id="post-search" type="search" maxLength={120} value={filters.q}
            onChange={(event) => updateBrowser("q", event.target.value)} placeholder="搜索文章…" aria-describedby="post-search-hint" />
        </label>
        <span id="post-search-hint" className="sr-only">支持多个关键词，用空格分隔，可与分类和标签组合查找。</span>
        <label className="article-select">
          <Tags size={16} aria-hidden />
          <span className="sr-only">按标签筛选</span>
          <select id="post-tag" value={filters.tag} onChange={(event) => updateBrowser("tag", event.target.value)}>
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
        {filtered && <FilterLink filters={{ view: filters.view }}>清除全部筛选</FilterLink>}
      </div>
      {results.length ? (
        indexView ? <PostIndex posts={results} filters={filters} /> :
          <PostMap posts={results} categories={categories} filters={filters} slug={params.get("article")} onPick={preview} />
      ) : (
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
      <div className="article-tools"><h2 id="article-browser-title">技术文章</h2></div>
      <PostIndex posts={posts} />
    </>
  );
  return <Suspense fallback={fallback}><SearchablePosts posts={posts} /></Suspense>;
}

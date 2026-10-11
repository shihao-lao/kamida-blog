---
title: "SSR、CSR、SSG 与 SEO：首屏内容和交互分别在哪里完成"
date: "2026-01-28"
updated: "2026-10-11"
tags: ["React", "Next.js", "SEO", "渲染"]
category: "前端"
excerpt: "沿着请求、HTML 返回和交互接管的过程区分 SSR、CSR、SSG，解释搜索引擎的 JavaScript 渲染与 Hydration 一致性。"
---

理解渲染方式，可以把问题拆成两部分：浏览器收到的 HTML 有没有正文，页面交互何时可用。首屏有内容，并不代表按钮已经能处理 React 事件；组件在浏览器里有交互，也不代表正文只能在浏览器生成。

## 三种渲染方式的区别

| 方式 | 主要内容何时生成 | 首次 HTML | 常见适用场景 |
| --- | --- | --- | --- |
| CSR | 浏览器执行 JavaScript 时 | 常见为容器与资源引用 | 交互应用、后台系统 |
| SSR | 服务端处理请求时 | 包含服务端渲染内容，可流式返回 | 与请求相关的动态页面 |
| SSG | 构建时预生成 | 包含预生成内容 | 博客、文档、较少更新的页面 |

实际应用可以混合使用这些方式。初次请求返回 HTML，后续导航在客户端完成，是常见组合。框架还提供缓存、增量更新等机制，不能只凭文件里有没有 `"use client"` 就判断页面属于哪一种。

## CSR：浏览器完成内容生成

典型链路是：请求 HTML 容器，加载 JavaScript，获取数据，再更新 DOM。下面是浏览器中的最小示意，假设页面已经有 `<div id="root"></div>`，并且同源接口返回标题与摘要。

```js
async function showArticle() {
  const root = document.getElementById("root");
  if (!root) return;

  root.textContent = "加载中…";

  try {
    const response = await fetch("/api/article");
    if (!response.ok) throw new Error("文章加载失败");
    const article = await response.json();

    const heading = document.createElement("h1");
    heading.textContent = article.title;

    const paragraph = document.createElement("p");
    paragraph.textContent = article.summary;

    root.replaceChildren(heading, paragraph);
  } catch {
    root.textContent = "暂时无法加载文章，请稍后重试。";
  }
}

showArticle();
```

这里使用 `textContent`，避免把接口返回的文本直接拼进 `innerHTML`。如果确实要展示富文本，应经过可信的渲染与清理流程。

CSR 的首屏会受到包体、脚本执行和数据请求的共同影响，但并不是所有 CSR 页面都必须等一次额外接口请求：应用可以缓存或提前提供数据。

## SSR 与 SSG：正文先进入 HTML

SSR 可以先在服务端获取数据，再生成包含标题与正文的 HTML；流式渲染也可以先返回已准备好的部分。浏览器展示内容仍需解析 HTML、CSS 并加载相关资源，所以“SSR 一定更快”不是普遍结论。接口很慢时，服务端响应时间也可能变长。

SSG 把这一步放到构建阶段。它适合内容可预先确定的文章，通常方便利用静态缓存，但更新内容需要重新构建，或使用框架提供的重新验证机制。

### 这个博客属于哪一种？

本博客从本地 Markdown 读取文章，使用 `generateStaticParams` 为已发布文章生成详情路由。当前构建会预生成文章页面，属于 SSG；正文与摘要不依赖读者打开页面后的 AI 请求。

主题切换等交互由客户端组件处理。在 Next.js App Router 的首次页面加载中，Client Components 也可以参与服务端预渲染，之后在浏览器接上交互。Server Components 则可以在构建时或服务端执行；它们与“每次请求 SSR”不是同一个概念。参见 [Next.js 的 Server 与 Client Components 文档](https://nextjs.org/docs/app/getting-started/server-and-client-components)。

## SEO：能渲染 JavaScript，不等于没有成本

Google 的处理包含抓取、渲染和索引，能够执行 JavaScript。把爬虫一概说成“只读 HTML，不会跑 JS”是不准确的。脚本是否可访问、资源是否被阻止、接口是否成功，都会影响渲染；其他抓取器和分享预览服务的能力也不一定相同。参见 [Google 的 JavaScript SEO 文档](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)。

让核心正文直接存在于响应 HTML，可以减少对浏览器脚本执行的依赖。除此之外，还应检查：

- 每篇内容有稳定、可访问的 URL，并返回正确的 HTTP 状态码。
- 标题、描述、语义标题层级与实际内容一致。
- canonical 指向正式地址，站内链接使用可抓取的链接。
- 站点地图包含已发布页面，草稿与不存在的页面不会伪装成正常文章。
- 内容有实际信息价值，页面在移动设备上可阅读。

SSR 或 SSG 能改善内容获取方式，但不能保证收录或排名；sitemap 也只是帮助发现 URL。

## Hydration：复用 HTML，再接上交互

使用 React 时，服务端可以先生成 HTML，客户端再用 `hydrateRoot` 复用已有 DOM 并接上状态与事件处理。下面演示共享组件的原则，不是一套直接运行的完整构建项目；服务端需要 JSX 编译，客户端模块需要打包。

共享组件 `Counter.jsx`：

```jsx
import { useState } from "react";

export default function Counter({ initialCount }) {
  const [count, setCount] = useState(initialCount);

  return (
    <button type="button" onClick={() => setCount((value) => value + 1)}>
      点赞：{count}
    </button>
  );
}
```

服务端生成内容的片段：

```jsx
import { renderToString } from "react-dom/server";
import Counter from "./Counter.jsx";

const html = renderToString(<Counter initialCount={0} />);
// 将 html 放入响应中的 <div id="root">...</div>，并加载打包后的客户端脚本。
```

客户端入口：

```jsx
import { hydrateRoot } from "react-dom/client";
import Counter from "./Counter.jsx";

const root = document.getElementById("root");
if (root) {
  hydrateRoot(root, <Counter initialCount={0} />);
}
```

两端使用同一个组件和初始值，首轮输出才容易保持一致。若真实数据来自服务端，应通过框架提供的安全数据传递机制共享，不要随意把未经处理的 JSON 插入脚本标签。参见 [React 的 hydrateRoot 文档](https://react.dev/reference/react-dom/client/hydrateRoot)。

## 常见的水合不一致原因

- 渲染时读取 `Date.now()` 或随机数，两端得到不同结果。
- 首次渲染直接依据 `window`、`localStorage` 分支，服务端与浏览器输出不同。
- 使用不同的初始数据、时区或格式化规则。
- HTML 嵌套不合法，浏览器修正 DOM 后与 React 预期不同。

处理时先让服务端与客户端首轮结果一致，再把确实依赖浏览器的更新放到合适的客户端生命周期中。`suppressHydrationWarning` 只适合有限场景，不能用来掩盖整个页面结构的差异。

## 如何选择？

内容较稳定的博客和文档，可以优先考虑 SSG；需要请求上下文的数据，再考虑服务端动态渲染与缓存。登录后的后台通常不依赖搜索收录，可以把客户端交互作为重点。交互组件多并不意味着必须让整页只做 CSR。

做决定前，把首屏内容、数据更新频率、交互复杂度和缓存需求写清楚，比先选一个缩写更有效。


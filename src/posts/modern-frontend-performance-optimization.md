---
title: "前端性能优化：从 Web Vitals 到可验证的改进"
date: "2026-02-08"
updated: "2026-10-11"
tags: ["性能优化", "Web Vitals", "React", "Vue", "JavaScript"]
category: "前端"
excerpt: "围绕 LCP、INP、CLS 建立测量、定位、优化、复测的流程，提供图片、主线程、组件更新和缓存的示例，避免凭感觉优化。"
---

性能优化应从一个明确的问题开始：是正文出现得慢、点击没有及时反馈，还是加载时布局跳动？先找到用户遇到的瓶颈，再选择措施。仅增加缓存、拆包或给所有组件加 memo，未必能改善实际体验。

本文的代码用于说明具体优化方式，不包含未经测量的收益数字。迁移到项目时，要以自己的页面、设备和数据验证结果。

## 先分清真实用户数据与实验室数据

真实用户监控（RUM）描述访问者实际经历，受设备、网络、缓存与交互行为影响。实验室测试则在可控条件下复现问题，适合分析和回归。两者互相补充，不能把一次本地跑分当成所有用户的体验。

当前 Core Web Vitals 是：

| 指标 | 主要反映 | 良好阈值 |
| --- | --- | --- |
| LCP：Largest Contentful Paint | 主要内容出现速度 | 不超过 2.5 秒 |
| INP：Interaction to Next Paint | 交互后的视觉响应 | 不超过 200 毫秒 |
| CLS：Cumulative Layout Shift | 页面布局稳定性 | 不超过 0.1 |

评估时看第 75 百分位（P75），并区分移动端与桌面端。FID 已被 INP 替代，不应继续作为当前核心指标。参见 [web.dev 的 Web Vitals 定义](https://web.dev/articles/vitals)。

没有足够访问或交互数据时，指标可能缺失；“没采集到 INP”不等于“INP 为 0”。Lighthouse 的 TBT 可以帮助排查阻塞，但不能直接替代线上 INP。

## 测量：使用能正确计算指标的工具

不要把指标缩写转为小写后交给 `PerformanceObserver`。浏览器性能条目的类型并不是 `lcp`、`inp`、`cls`，而且最终指标还涉及页面生命周期与聚合规则。

下面使用 `web-vitals` 在浏览器入口记录指标；项目需要先安装该库。示例只输出本地日志，没有预设上报接口。

```js
import { onCLS, onINP, onLCP } from "web-vitals";

function recordMetric(metric) {
  console.log({
    name: metric.name,
    value: metric.value,
    rating: metric.rating,
    id: metric.id,
  });
}

onLCP(recordMetric);
onINP(recordMetric);
onCLS(recordMetric);
```

正式上报时，应按指标 `id` 等信息聚合，并正确处理同一次访问的后续更新，避免当成多个独立访问统计。只收集必要字段，不附带用户输入、令牌或完整敏感 URL。参见 [web-vitals 的官方使用说明](https://github.com/GoogleChrome/web-vitals)。

排查时用 Chrome DevTools Performance 记录一次完整操作，检查网络瀑布、主线程长任务、绘制与布局；查看问题发生在哪里，再决定优化对象。参见 [Chrome 的性能分析文档](https://developer.chrome.com/docs/devtools/performance)。

## LCP：先找到真正的首屏关键资源

LCP 慢可能来自服务端响应、资源发现太晚、资源下载慢，或者下载后仍被渲染工作阻塞。缩小一张图片，只有在它是瓶颈时才会明显改善指标。

对于首屏的大图，可以提前让浏览器发现它，提供合适尺寸，并避免懒加载：

```html
<img
  src="/images/hero-960.webp"
  srcset="/images/hero-480.webp 480w, /images/hero-960.webp 960w"
  sizes="(max-width: 600px) 100vw, 960px"
  width="960"
  height="540"
  fetchpriority="high"
  alt="文章主题示意图"
/>
```

示例图片需要提前生成，`sizes` 也应符合真实布局。屏幕外的非关键图片再使用 `loading="lazy"`。不要把所有图片都设置为高优先级，否则它们仍会互相竞争。

若 LCP 来自 CSS 背景图，浏览器可能要先下载并解析 CSS 才能发现资源；必要时可对实际关键图预加载。不要同时预加载大量候选图或重复请求不同 URL。参见 [web.dev 的 LCP 优化指南](https://web.dev/articles/optimize-lcp)。

## INP：让输入反馈及时出现

交互延迟可能发生在事件处理前、处理过程中，或处理后的渲染阶段。一个任务即使被放进 `setTimeout` 或 `requestIdleCallback`，执行起来仍可能长期占用主线程。

对于可分批的计算，可以主动让出主线程：

```js
async function yieldToBrowser() {
  if (globalThis.scheduler?.yield) {
    await globalThis.scheduler.yield();
  } else {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

async function doubleInBatches(values) {
  const result = [];
  let index = 0;

  while (index < values.length) {
    const start = performance.now();

    do {
      result.push(values[index] * 2);
      index += 1;
    } while (index < values.length && performance.now() - start < 5);

    if (index < values.length) await yieldToBrowser();
  }

  return result;
}
```

乘法只是示例，简单的小数组通常不需要这样处理。实际每项工作本身很耗时时，分批仍无法打断单项执行，应考虑优化算法或移到 Worker；Worker 还会有通信与数据复制成本。

`scheduler.yield()` 的支持范围需要核对，回退方案只是在事件循环中等待后续任务，不提供相同的调度保证。参见 [MDN 的 scheduler.yield 文档](https://developer.mozilla.org/en-US/docs/Web/API/Scheduler/yield)和 [INP 优化指南](https://web.dev/articles/optimize-inp)。

### React 搜索：输入更新不要放进 transition

受控输入框的值应及时更新，较慢的结果区域可以使用延迟值。下面假设 `items` 是稳定的 `{ id, title }` 数组：

```jsx
import { memo, useDeferredValue, useMemo, useState } from "react";

const Results = memo(function Results({ items, query }) {
  const filtered = useMemo(() => {
    const keyword = query.toLowerCase();
    return items.filter((item) => item.title.toLowerCase().includes(keyword));
  }, [items, query]);

  return (
    <ul>
      {filtered.map((item) => <li key={item.id}>{item.title}</li>)}
    </ul>
  );
});

export default function Search({ items }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;

  return (
    <section>
      <input
        aria-label="搜索文章"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {isStale && <p role="status">正在更新结果…</p>}
      <Results items={items} query={deferredQuery} />
    </section>
  );
}
```

`useDeferredValue` 调整结果更新的优先级，不会减少网络请求，也不会让一个同步筛选函数自动分批。数据特别多时还需要索引、分页或虚拟列表；对接口搜索的防抖和过期请求处理则是另一层问题。参见 [React 的 useDeferredValue 文档](https://react.dev/reference/react/useDeferredValue)。

## 组件优化：先看是否真的发生无效更新

`memo` 比较 props，不保证组件永远不渲染。组件自己的状态和使用的 Context 变化仍会触发更新。自定义比较函数必须覆盖影响输出与行为的 props，不能只比较 `data.id`，忽略同一条数据的标题变化或回调闭包。

用 Profiler 确认成本较高的重复渲染，再考虑 `memo`、`useMemo` 或 `useCallback`。如果父组件每次都创建新对象或数组，相关缓存可能无法命中；修正数据流通常比堆叠缓存更有效。参见 [React 的 memo 文档](https://react.dev/reference/react/memo)。

Vue 中也应先保持 props 稳定，再按需使用 `computed`、异步组件或列表虚拟化。`v-once` 适合确实不再更新的内容；`v-memo` 的依赖必须包含影响输出的值。`watchEffect` 是副作用机制，不会自动使计算更快。参见 [Vue 的性能指南](https://vuejs.org/guide/best-practices/performance.html)。

## CLS：在资源到达前预留位置

图片明确设置 `width`、`height` 或宽高比；异步组件、广告和嵌入内容使用符合真实布局的占位区域。不要在用户阅读时突然向正文上方插入内容。

字体使用 `font-display: swap` 可以先显示回退字体，但字体替换仍可能改变排版。是否预加载、使用系统字体或调整回退字体指标，需要结合首屏字体资源与布局偏移分析。参见 [CLS 优化指南](https://web.dev/articles/optimize-cls)。

## 加载与缓存：按资源性质配置

代码分割适合暂时用不到的编辑器、图表等较重功能。组件用了 `lazy` 却仍在首屏立即渲染，通常仍会马上请求它；“使用动态导入”与“减少首屏资源”不是同一个结果。

缓存也不能对所有静态资源一律设置永久有效：

```http
# 带内容哈希、内容改变时 URL 也改变的公开资源
Cache-Control: public, max-age=31536000, immutable

# 需要使用前向服务器验证的 HTML，可结合 ETag
Cache-Control: no-cache

# 不应被缓存保存的敏感响应
Cache-Control: no-store
```

这里每组表示不同响应的示例，不是把三条头部同时设置在一个响应上。`no-cache` 允许保存但要求验证；`no-store` 才是不保存。涉及用户身份的响应不能随意进入公共 CDN 缓存。参见 [MDN 的 Cache-Control 说明](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control)。

## 把优化落到这个博客上

这个博客的文章已经静态生成，继续优化时可以按以下顺序取证：

1. 打开文章，识别实际 LCP 元素，查看背景图和字体是否阻塞正文出现。
2. 检查页面传给浏览器的脚本，确认交互组件是否需要当前依赖。
3. 记录主题切换和页面导航，查看是否出现主线程阻塞或布局跳动。
4. 只修改确认的瓶颈，用同样页面、设备和网络条件复测。

记录表可以写成“问题、证据、修改、同条件结果、回归检查”。没有真实测量时保留空值，不填写虚构的提升百分比。实验室测试重复多次看稳定趋势，线上则在足够样本下比较相同口径的 P75；还要确认功能、键盘操作和视觉表现没有退化。

每次优化都应回答：哪一步减少了等待或工作量，证据是什么，是否值得保留这项复杂度。

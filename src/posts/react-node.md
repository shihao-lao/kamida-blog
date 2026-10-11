---
title: "ReactNode 与 ReactElement：如何为组件内容选择类型"
date: "2026-02-01"
updated: "2026-10-11"
tags: ["React", "TypeScript"]
category: "前端"
excerpt: "从 children 和插槽设计出发，比较 ReactNode、ReactElement 与 React.JSX.Element，说明类型约束、运行时判断和 React 19 的版本差异。"
---

封装组件时，`children`、`icon`、`renderItem` 都在接收 UI 内容，但它们不一定需要同样的类型。选择的关键是：调用方能传哪些值，以及组件内部会怎样使用这些值。

## ReactElement 描述一个元素

JSX 表达式通常产生一个 React 元素，例如 `<div />` 或 `<Button />`。元素是描述 UI 的对象，不是已经创建的 DOM 节点。理解结构时，可以关注 `type`、`props`、`key`，但不要依赖内部字段或直接修改元素。

```tsx
import type { ReactElement } from "react";

type IconButtonProps = {
  icon: ReactElement;
  label: string;
};

function IconButton({ icon, label }: IconButtonProps) {
  return (
    <button type="button">
      {icon}
      {label}
    </button>
  );
}

const valid = <IconButton icon={<span aria-hidden="true">★</span>} label="收藏" />;
// const invalid = <IconButton icon="★" label="收藏" />; // 类型错误
```

这个约束排除了字符串、数字、普通数组和空值。但它只说明传入的是元素，不能保证是某一种 HTML 标签；`<>...</>` 也是一个元素。React 官方也说明，TypeScript 无法通过这类 JSX 类型约束保证 children 只能是 `<li>` 等特定标签。参见 [React 的 TypeScript 指南](https://react.dev/learn/typescript)。

## ReactNode 表达更宽的内容范围

`ReactNode` 适合直接放进 JSX 的内容。常见值包含元素、文本、数字、节点集合、Portal，以及不显示内容的 `null`、`undefined`、布尔值。

```tsx
import type { ReactNode } from "react";

type CardProps = {
  title: ReactNode;
  children?: ReactNode;
};

function Card({ title, children }: CardProps) {
  return (
    <section>
      <header>{title}</header>
      <div>{children}</div>
    </section>
  );
}

const cards = (
  <>
    <Card title="标题">正文</Card>
    <Card title={<strong>加粗标题</strong>}>{123}</Card>
    <Card title={null}>{false}</Card>
    <Card title="列表">
      {[<span key="a">A</span>, <span key="b">B</span>]}
    </Card>
  </>
);
```

“可以作为节点”与“屏幕上一定有内容”不同。`false` 和 `null` 都是合法节点，但不会显示文本。普通对象如 `{ name: "Tom" }` 则不能直接作为 children 渲染，应读取字段或显式序列化。

### 类型定义有版本差异

React 的运行时代码、内部 Flow 类型和 `@types/react` 中的 TypeScript 定义不是同一份文件。不要把某个历史版本的 `React$Element` 联合类型直接当成当前 TypeScript 的 `ReactNode`。

React 19 的类型定义还覆盖 `bigint` 和受支持的异步节点等情况。Promise 能否用于具体位置，需要结合 React、渲染器、Suspense 和框架的支持判断，不能由此认为任意异步对象都能随意渲染。最准确的范围是项目实际安装的类型声明。参见 [@types/react 的维护源码](https://github.com/DefinitelyTyped/DefinitelyTyped/blob/master/types/react/index.d.ts)。

Context Provider、Consumer 和 JSX Fragment 生成的内容通常已经属于元素范畴，不需要把它们当成 TypeScript `ReactNode` 中另外几类互不相交的对象。

## 组件、元素与组件类型要分开

```tsx
import type { ComponentType, ReactElement } from "react";

function Badge({ text }: { text: string }) {
  return <span>{text}</span>;
}

const element: ReactElement = <Badge text="新文章" />;
const Component: ComponentType<{ text: string }> = Badge;
const another = <Component text="推荐" />;
```

`Badge` 是组件函数，`<Badge />` 是元素。API 如果需要调用方传一个已经创建的 UI，用 `ReactElement` 或 `ReactNode`；如果需要组件内部自行创建元素并传入 props，则考虑 `ComponentType<Props>`。组件函数本身不是普通的 children。

## React.JSX.Element 用在哪里？

在现代 React TypeScript 项目中，`React.JSX.Element` 表达 JSX 表达式的元素类型。旧资料里常见全局 `JSX.Element`，能否使用取决于类型版本与配置。

组件返回值通常交给 TypeScript 推断即可。如果明确只返回一个元素或 `null`，可以写：

```tsx
import type { ReactElement } from "react";

function EmptyState({ visible }: { visible: boolean }): ReactElement | null {
  if (!visible) return null;
  return <p>暂无文章</p>;
}
```

不要把 `ReactElement | null` 当成所有组件都必须遵守的返回类型。组件也可能返回字符串、数字或节点集合；较新的 React 与 TypeScript 类型支持更宽的返回值。显式标注应符合当前组件的真实契约。

## 运行时判断：isValidElement 不是可渲染性检查

```tsx
import { isValidElement } from "react";

console.log(isValidElement(<div />)); // true
console.log(isValidElement(123)); // false
console.log(isValidElement(null)); // false
console.log(isValidElement([<div key="a" />])); // false
```

数字和数组可以是可渲染节点，但不是单个元素。Portal 也可以渲染，却不会被 `isValidElement` 判断为元素。只有当代码确实需要读取元素属性等操作时，才使用这个判断；它不能回答“这个值是否属于 ReactNode”。参见 [React 的 isValidElement 文档](https://react.dev/reference/react/isValidElement)。

## 常见接口如何选择？

| 接口目的 | 常用类型 | 原因 |
| --- | --- | --- |
| children、标题、页脚插槽 | `ReactNode` | 接受文本、元素和空内容 |
| 必须传一个元素的 icon | `ReactElement` | 排除文本、数组和空值 |
| 组件内部创建 UI 并传 props | `ComponentType<Props>` | 接收组件类型 |
| renderItem 回调 | `(item: Item) => ReactNode` | 返回内容，类型描述输入与输出 |
| 明确返回单个元素的函数 | `ReactElement` 或 `React.JSX.Element` | 按函数实际返回值约束 |

这些类型影响编译期接口设计，本身不会决定 SSR、SEO 或 Hydration。服务端与客户端首轮渲染的数据不一致，才可能造成水合问题；把 `ReactNode` 换成 `ReactElement` 不会自动解决它。相关机制可阅读 [SSR、CSR、SSG 与 SEO](/posts/ssr-csr-seo)。

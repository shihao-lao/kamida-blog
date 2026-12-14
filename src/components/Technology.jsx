import {
  Activity, Atom, Blocks, Bot, BrainCircuit, CodeXml, Cpu, Database, GitBranch,
  Globe2, Layers, Link2, MessagesSquare, Network, Radio, Waypoints, Wind, Zap,
} from "lucide-react";

// Ordered by latitude on the globe. Notes distinguish project experience from blog topics.
export const technologies = [
  ["Next.js", "#151b28", "N", "我用 Next.js 做过多智能体对话平台，也在游戏聚合平台中用 SSR 和 SSG 优化页面加载。"],
  ["Git", "#ef542e", GitBranch, "从功能分支、提交到合并请求，我把团队协作流程整理成了一篇文章。", "git-use"],
  ["Vue", "#14a87d", "V", "我使用过 Vue 2 和 Vue 3，了解选项式和组合式 API。"],
  ["FastAPI", "#05998a", Zap, "我用 Python 和 FastAPI 搭建基础后端服务。"],
  ["TypeScript", "#2676d4", "TS", "在多智能体对话平台里，我用 TypeScript 和 Next.js 开发前端。"],
  ["SSE", "#008ebf", Radio, "我封装过流式消息处理，支持逐字展示回复和中途停止生成。"],
  ["Webpack", "#3178d7", Blocks, "我用 Webpack 做前端构建，关注代码拆分、动态导入和打包优化。"],
  ["Python", "#3974ab", CodeXml, "我用 Python 开发基础后端服务，也用 LangChain 构建知识库对话流程。"],
  ["RAG", "#7955e8", Database, "在 AI 面试知识库中，我把检索到的资料加入对话上下文，再交给模型生成回答。"],
  ["AI Agent", "#2865ff", Bot, "我参与了多智能体对话平台的前端开发，负责流式消息处理与中断控制。"],
  ["React", "#009ed4", Atom, "我用 React 和 Hooks 开发交互界面，也整理了组件内容的类型选择。", "react-node"],
  ["Redis", "#de4743", Layers, "Redis 是我在基础后端开发中使用的缓存工具。"],
  ["MCP", "#6366ed", Network, "博客专题 · 我在 Agent 鉴权文章中讨论了 MCP 工具调用与权限边界。", "agent-authorization"],
  ["JavaScript", "#d49a00", "JS", "我在博客里拆解了作用域、this、call、apply 和 bind 的行为。", "js-this"],
  ["LangChain", "#008779", Link2, "我用 LangChain 串起提示模板、知识检索和模型调用，构建面试知识库的对话流程。"],
  ["Web Vitals", "#f07c20", Activity, "我在前端监控 SDK 中使用 PerformanceObserver 采集 FCP、LCP 和资源耗时。", "modern-frontend-performance-optimization"],
  ["多轮对话", "#7c52df", MessagesSquare, "AI 面试知识库支持连续追问，回答会结合前面的对话和检索结果。"],
  ["PostgreSQL", "#3771a4", Database, "我使用 PostgreSQL 进行基础后端开发，处理结构化数据。"],
  ["OAuth", "#e4812f", Waypoints, "博客专题 · 在写作 Agent 的例子里，我分析了写草稿和发布文章所需的不同授权。", "agent-authorization"],
  ["Tailwind CSS", "#099dc6", Wind, "我用 Tailwind CSS 编写页面样式，处理不同屏幕下的布局。"],
  ["ChatOpenAI", "#035f60", BrainCircuit, "在面试知识库中，我把 ChatPromptTemplate 与 ChatOpenAI 组合起来调用模型。"],
  ["Vite", "#8058e8", Zap, "我用 Vite 做前端开发与构建，也关注按需加载和打包优化。"],
  ["CI/CD", "#397af2", Cpu, "我参与过前端 CI/CD 流水线建设，让代码提交后自动构建部署。"],
  ["SSR", "#5b66d9", Globe2, "我曾使用 Next.js 服务端渲染开发多语言游戏聚合平台。", "ssr-csr-seo"],
];

export function TechName({ item }) {
  const [name, color, Icon] = item;
  return (
    <span className="tech-name" style={{ "--tech": color }}>
      {typeof Icon === "string" ? <b aria-hidden="true" data-logo={Icon}>{Icon}</b> : <Icon aria-hidden="true" />}
      {name}
    </span>
  );
}

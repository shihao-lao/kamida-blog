# 此项目为使用next+tailwind所搭建的个人博客用于记录前端学习中所遇到的一些问题,并且进行解决

## 技术栈

- **框架**：Next.js 16（App Router，文章静态生成）
- **样式**：Tailwind CSS + PostCSS
- **语言**：JavaScript（可扩展 TypeScript）
- **内容**：Markdown + YAML frontmatter，以及 MongoDB 文章，统一文章元数据与 HTML 清理
- **部署平台**：Vercel
- **代码规范**：ESLint + jsconfig.json

[👉 在线访问博客](https://kamida-blog.vercel.app)

## 本地开发与检查

使用 Node.js 22 或更新版本，统一使用 npm 和仓库中的 package-lock.json：

```bash
npm ci
npm run dev
npm run lint
npm run test
npm run build
```

## 添加与发布文章

在 `src/posts` 添加 Markdown，文件名使用小写字母、数字和连字符，如 `react-hooks.md`：

```yaml
---
title: "React Hooks 实践"
date: "2026-10-11"
category: "前端"
tags: ["React", "JavaScript"]
excerpt: "文章的简短介绍，用于列表、分享和搜索结果。"
draft: false
---
```

`title` 和 `date` 必填，日期必须有效；旧的未补零日期与 `tag` 字符串仍可读取，但新文章统一使用上述格式。`excerpt` 缺省时从正文提取，`category` 缺省时归入“未分类”。可选 `updated` 表示最近内容更新时间，不能早于发布日期。`draft: true` 的文章不会出现在列表、静态路由或站点地图中，也不能通过详情地址访问。

修改文章后重新构建并部署。每篇文章包含独立标题、描述、canonical 与 Open Graph 信息；站点提供 `/sitemap.xml`、`/robots.txt` 和 `/opengraph-image`。部署到自定义域名时通过 `SITE_URL` 配置正式地址。

## MongoDB 与新增互动功能

在 `.env.local` 配置 `MONGODB_URI` 后启用 MongoDB 个人资料、评论与访问量统计。首页保留座右铭轮播。

仓库中的 Markdown 是同名文章的优先来源，确保内容修订部署后立即生效；数据库中独有的文章也会显示，使用相同的日期、标签和草稿校验。未配置数据库或连接失败时，本地文章仍可访问。数据库文章页面、首页和站点地图每 60 秒重新验证。

`node scripts/migrate.js --dry-run` 可在本机预览迁移，不连接或写入数据库；`node scripts/migrate.js` 会将本地文章和个人资料写入 MongoDB。迁移不会修改评论或访问量。

## AI 总结

复制 `.env.example` 为 `.env.local`，填写 `CHATANYWHERE_API_KEY`，然后在发布前运行：

```bash
npm run summaries
```

此命令会将已发布文章发送给 ChatAnywhere，串行生成并保存到 `src/generated/summaries.json`。已有且内容未变的总结直接跳过；正文、标题或提示词版本变化会使旧总结失效。失败时保留已成功生成的结果，重新运行即可继续。单篇正文超过 30,000 字符时不会截断生成，应自行整理摘要。

将生成的 JSON 和文章一起提交、构建、部署即可。读者访问文章时不调用 AI 服务；未找到对应缓存、缓存过期或条目格式错误时显示文章摘要，页面不会暴露密钥配置或第三方错误。`src/generated/summaries.json` 需保留为有效 JSON 文件；空缓存使用 `{}`，JSON 语法错误会在构建时报告。API Key 仅保存在本机环境文件中，网站部署本身不需要此密钥。

## 个人心得
- 在开发这个博客的过程中，我深刻体会到：

Next.js App Router + Tailwind CSS 的组合能极大提升开发效率，同时保持代码简洁和性能优秀。
记录学习过程中的“踩坑”与“填坑”过程，不仅帮助自己加深理解，也能为后来者提供参考。
技术博客不是单纯的知识堆砌，而是将复杂概念用通俗易懂的方式表达出来，这本身就是一次很好的技术输出练习。
持续更新、保持热情，是个人博客最宝贵的价值。

## 未来计划：
- 增加文章搜索和标签系统
- 丰富 Markdown 文章内容和深度
- 集成更多前端实战案例和源码演示

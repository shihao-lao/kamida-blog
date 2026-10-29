# 此项目为使用next+tailwind所搭建的个人博客用于记录前端学习中所遇到的一些问题,并且进行解决

## 技术栈

- **框架**：Next.js 16（App Router，文章静态生成）
- **样式**：Tailwind CSS + PostCSS
- **语言**：JavaScript（可扩展 TypeScript）
- **内容**：Markdown + YAML frontmatter，是文章的唯一来源，统一元数据与 HTML 清理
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

互动接口的真实 MongoDB 集成测试可在独立本机测试实例上执行：设置 `TEST_MONGODB_URI=mongodb://127.0.0.1:测试端口` 后运行 `npm run test`。测试只接受回环地址，创建随机测试数据库并在完成后删除；未设置时会跳过该项，不会访问 `.env.local` 的部署数据库。

## 添加与发布文章

在 `src/posts` 添加 Markdown，文件名使用小写字母、数字和连字符，如 `react-hooks.md`：

也可以运行 `npm run post:new -- react-hooks` 生成带元数据的草稿；命令不会覆盖同名文件。新草稿默认 `draft: true`，本地开发时也不会公开，完成后改为 `false`。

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

### 可以在哪里写文章

- **本地编辑器**：在 VS Code、Typora 或 Obsidian 中编辑 `src/posts/*.md`。图片放到 `public/img/文章名/`，正文通过 `/img/文章名/图片名.png` 引用。保存后本地开发服务会更新，生产站点需要提交并重新部署。
- **GitHub 网页**：在仓库 `src/posts` 目录添加或编辑 `.md`，填写同样的 frontmatter。仓库已接入部署平台自动部署时，提交会触发发布；多人协作可通过分支和 PR 审核。
- **后续在线编辑后台**：可接入将 Markdown 提交到 Git 的 CMS，让网页编辑仍写入同一来源。目前没有部署网页后台，也没有开放匿名文章写入接口。Vercel 运行时写本地文件不能作为持久发布方案。

图片也需要一并提交。建议用草稿分支预览，并在发布前执行 `npm run test`、`npm run lint`、`npm run build`。

## 分类浏览与搜索

首页支持按文章 `category` 分类浏览，分类入口显示对应文章总数；可叠加标签和关键词筛选。关键词匹配标题、摘要、分类与标签，不区分英文大小写，多个关键词以空格分隔且需同时匹配。搜索不包含文章全文。

筛选在浏览器本地完成，不依赖数据库，地址中的 `category`、`tag`、`q` 参数可用于分享、刷新恢复和浏览器前进/后退。文章卡片的标签、详情页的分类也可进入筛选。新增文章的分类与标签会自动出现在列表中。

文章列表接口同样支持 `GET /api/posts?category=JavaScript&tag=this&q=bind`；各条件取交集，返回格式保持不变。

## MongoDB 与互动功能

在 `.env.local` 配置 `MONGODB_URI` 后启用 MongoDB 个人资料、评论与访问量统计。连接池限制为每实例 10 个连接，并设置连接与等待超时。评论查询和限流 TTL 索引在首次访问互动接口时初始化，也可通过迁移命令提前初始化；数据库账号需有创建索引权限。

首页、详情、文章/标签接口、静态路由、站点地图和摘要脚本全部只读 `src/posts`，不会连接数据库查文章。旧数据库 `posts` 集合不会自动删除。若数据库有独有文章，先运行 `node scripts/export-posts.mjs --dry-run` 检查，再运行 `npm run posts:export` 导出到仓库（已有文件跳过、不覆盖），检查并提交后再切换部署。

### 阅读量

文章阅读量独立存储在 `post_stats`（`_id` 为文章 slug），不存在计数时使用原子 upsert 创建，不需要在数据库存放文章正文。全站计数沿用 `visitors`，保留已有数据。不存在和草稿文章不能计数。相同 IP 对同一计数器 60 秒内仅计一次，这属于做了短期去重的访问计数，并非独立访客统计。

升级前执行 `node scripts/migrate.js --dry-run` 查看计划，再执行 `npm run db:migrate` 创建索引，并将旧 `posts.views` 迁移到 `post_stats`。迁移使用 `$max` 保留两者中的较大值，可重复执行但不会将两份计数相加；建议在新版本接收访问前执行。迁移不删除旧文章、不修改评论和全站计数；已有个人资料不会覆盖。

### 评论

- `GET /api/comments?slug=react-node&limit=20`：只返回公开评论；默认 20 条，最大 50 条，按时间和 ID 倒序。使用响应的 `pagination.nextCursor` 继续获取下一页。
- `POST /api/comments`：JSON 包含 `slug`、可选 `nickname`、`content`；昵称最长 20 字，正文 1–1000 字，整体请求最多 8 KiB。严格校验类型、JSON、文章存在性和请求来源。
- 新评论默认 `pending`，不会进入公开列表；`COMMENTS_REQUIRE_APPROVAL=false` 才会立即公开。旧版没有 `status` 的历史评论保留公开状态。
- 同一 IP 每 60 秒最多提交一条评论，跨文章共享限制。MongoDB 唯一 `_id` 与条件更新保证并发时只放行一次；TTL 仅负责清理，过期判断不依赖后台清理时机。429 响应带 `Retry-After`。
- 前台支持加载更多、错误重试、待审核提示；数据库未配置或不可用时返回 503，禁用评论提交，不会伪装成“暂无评论”。评论仅按纯文本展示。

仅在持有数据库凭据的本机终端审核，没有公开管理接口：

```bash
npm run comments:review
node scripts/review-comments.mjs approve <评论ID>
node scripts/review-comments.mjs reject <评论ID>
```

首次命令列出最早的 20 条待审核评论；通过后可继续列出后续评论。IP 仅用于计算限流键，不保存在评论中，也不通过接口返回。Vercel 使用其覆盖的 IP 头；自建代理应先保证覆盖/清除访客伪造的头，再配置 `TRUSTED_IP_HEADER=x-real-ip` 等值。未识别到可信 IP 时所有请求共享限流桶；同一 NAT 出口的访问者也会共享限制。此机制是基础限流，不能代替面对持续攻击时的验证码或边缘防护。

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
- 扩展专题阅读与相关文章推荐
- 丰富 Markdown 文章内容和深度
- 集成更多前端实战案例和源码演示

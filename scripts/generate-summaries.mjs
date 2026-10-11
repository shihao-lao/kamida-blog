import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";
import { getAllPosts, getPost } from "../src/lib/posts.js";
import { getSavedSummary, getSummaryHash, getSummaryMessages, parseSummary } from "../src/lib/summary.js";

nextEnv.loadEnvConfig(process.cwd());
const outputPath = path.join(process.cwd(), "src/generated/summaries.json");
const summaries = JSON.parse(fs.readFileSync(outputPath, "utf8"));
const posts = getAllPosts().map(({ slug }) => getPost(slug));
const publishedSlugs = new Set(posts.map((post) => post.slug));
for (const slug of Object.keys(summaries)) {
  if (!publishedSlugs.has(slug)) delete summaries[slug];
}
const save = () => {
  const temporaryPath = `${outputPath}.tmp`;
  fs.writeFileSync(temporaryPath, `${JSON.stringify(summaries, null, 2)}\n`);
  fs.renameSync(temporaryPath, outputPath);
};
save();
for (const post of posts) {
  if (getSavedSummary(post, summaries)) { console.log(`已缓存：${post.slug}`); continue; }
  if (!process.env.CHATANYWHERE_API_KEY) {
    console.error("请在 .env.local 配置 CHATANYWHERE_API_KEY 后运行；文章页仍会显示文章摘要。");
    process.exitCode = 1;
    break;
  }
  try {
    const response = await fetch("https://api.chatanywhere.tech/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CHATANYWHERE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: process.env.CHATANYWHERE_MODEL || "gpt-3.5-turbo", temperature: 0.2, messages: getSummaryMessages(post.content, post.title) }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    summaries[post.slug] = { hash: getSummaryHash(post), ...parseSummary(data?.choices?.[0]?.message?.content) };
    save();
    console.log(`已生成：${post.slug}`);
    // 串行生成并控制频率；访客请求不会调用模型。
    await new Promise((resolve) => setTimeout(resolve, 1000));
  } catch (error) {
    const reason = error instanceof SyntaxError ? "返回内容不是有效 JSON"
      : error.name === "TimeoutError" ? "请求超时"
      : /^HTTP \d{3}$/.test(error.message) ? error.message : "请求失败或返回格式无效";
    console.error(`生成失败：${post.slug}（${reason}）；已保存成功结果，重新运行即可继续。`);
    process.exitCode = 1;
    break;
  }
}

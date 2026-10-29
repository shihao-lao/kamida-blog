import fs from "node:fs";
import path from "node:path";
import { stringify } from "yaml";
import nextEnv from "@next/env";
import { normalizePost } from "../src/lib/posts.js";
import { getDatabase, closeDatabase } from "../src/lib/mongodb.js";

nextEnv.loadEnvConfig(process.cwd());
const dryRun = process.argv.includes("--dry-run");
try {
  const db = await getDatabase();
  for await (const document of db.collection("posts").find({}).sort({ slug: 1 })) {
    const { content, ...metadata } = normalizePost({ ...document, category: document.category || undefined }, document.slug);
    const file = path.join(process.cwd(), "src/posts", `${metadata.slug}.md`);
    if (fs.existsSync(file)) { console.log(`跳过已有文章：${metadata.slug}`); continue; }
    const { slug, ...frontmatter } = metadata;
    if (!dryRun) fs.writeFileSync(file, `---\n${stringify(frontmatter)}---\n\n${content}`, { flag: "wx" });
    console.log(`${dryRun ? "将导出" : "已导出"}：${slug}`);
  }
} catch (error) {
  console.error(`导出失败：${error.message}`);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}

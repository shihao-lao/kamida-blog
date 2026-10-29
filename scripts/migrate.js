/** Initialize interaction indexes and copy legacy counters; never delete old posts. */
import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";
import { getInteractionDatabase, closeDatabase } from "../src/lib/mongodb.js";
import { migrateLegacyViews } from "../src/lib/legacy-views.js";

nextEnv.loadEnvConfig(process.cwd());
const dryRun = process.argv.includes("--dry-run");
if (dryRun) {
  console.log("迁移计划：创建评论查询索引和限流 TTL 索引；将 posts.views 合并到 post_stats；仅在缺失时初始化个人资料。");
  console.log("使用 $max 保留较大计数，可重复运行；原 posts、评论和全站访问量不会删除。建议在切换新版本前执行。");
  console.log("预览模式：未连接或修改数据库。");
} else {
  try {
    const db = await getInteractionDatabase();
    const count = await migrateLegacyViews(db);
    const person = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public/personData.json"), "utf8")).data;
    if (!await db.collection("profiles").findOne({})) {
      await db.collection("profiles").updateOne({ name: person.name || "kamida" }, {
        $setOnInsert: { ...person, name: person.name || "kamida", createdAt: new Date(), updatedAt: new Date() },
      }, { upsert: true });
    }
    console.log("互动索引已初始化，已处理旧阅读量：" + count + " 篇。");
  } catch (error) {
    console.error("迁移失败：" + error.message);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}

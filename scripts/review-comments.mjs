import nextEnv from "@next/env";
import { ObjectId } from "mongodb";
import { getInteractionDatabase, closeDatabase } from "../src/lib/mongodb.js";

nextEnv.loadEnvConfig(process.cwd());
const [action = "list", id] = process.argv.slice(2);
if (!["list", "approve", "reject"].includes(action) || (action !== "list" && !/^[a-f0-9]{24}$/i.test(id || ""))) {
  console.error("用法：node scripts/review-comments.mjs list | approve <评论ID> | reject <评论ID>");
  process.exit(1);
}
try {
  const db = await getInteractionDatabase();
  const comments = db.collection("comments");
  if (action === "list") {
    const pending = await comments.find({ status: "pending" }, { projection: { slug: 1, nickname: 1, content: 1, createdAt: 1 } })
      .sort({ createdAt: 1, _id: 1 }).limit(20).toArray();
    console.log(JSON.stringify(pending, null, 2));
  } else {
    const result = await comments.updateOne({ _id: new ObjectId(id) }, { $set: {
      status: action === "approve" ? "approved" : "rejected", moderatedAt: new Date(),
    } });
    if (!result.matchedCount) throw new Error("评论不存在");
    console.log(action === "approve" ? "已通过审核。" : "已拒绝展示。" );
  }
} catch (error) {
  console.error(`审核失败：${error.message}`);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}

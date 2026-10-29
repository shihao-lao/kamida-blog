import { ObjectId } from "mongodb";
import { ApiError, endpoint, json, readJson, requirePost, requireSameOrigin } from "./api-response.js";
import { getPost } from "./posts.js";
import { getInteractionDatabase } from "./mongodb.js";
import { acquireCooldown, getClientKey } from "./interaction-limits.js";

function publicComment(comment) {
  return {
    _id: comment._id.toString(), nickname: comment.nickname,
    content: comment.content, createdAt: comment.createdAt,
  };
}

function readCursor(value) {
  if (!value) return null;
  try {
    if (value.length > 200) throw new Error();
    const [date, id] = JSON.parse(Buffer.from(value, "base64url").toString());
    if (typeof date !== "string" || new Date(date).toISOString() !== date || !/^[a-f0-9]{24}$/.test(id)) throw new Error();
    return { createdAt: new Date(date), _id: new ObjectId(id) };
  } catch {
    throw new ApiError(400, "分页游标无效");
  }
}

export function createCommentsHandlers({ database = getInteractionDatabase, findPost = getPost, clientKey = getClientKey } = {}) {
  return {
    GET: endpoint(async (request) => {
      const query = new URL(request.url).searchParams;
      const slug = query.get("slug");
      requirePost(slug, findPost);
      const rawLimit = query.get("limit") ?? "20";
      if (!/^\d{1,2}$/.test(rawLimit) || Number(rawLimit) < 1 || Number(rawLimit) > 50) throw new ApiError(400, "每页条数必须为 1–50");
      const limit = Number(rawLimit);
      const cursor = readCursor(query.get("cursor"));
      const conditions = [{ $or: [{ status: "approved" }, { status: { $exists: false } }] }];
      if (cursor) conditions.push({ $or: [
        { createdAt: { $lt: cursor.createdAt } },
        { createdAt: cursor.createdAt, _id: { $lt: cursor._id } },
      ] });
      const db = await database();
      const rows = await db.collection("comments").find({ slug, $and: conditions }, {
        projection: { _id: 1, nickname: 1, content: 1, createdAt: 1 },
      }).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).toArray();
      const hasMore = rows.length > limit;
      const page = rows.slice(0, limit);
      const last = page.at(-1);
      const nextCursor = hasMore ? Buffer.from(JSON.stringify([new Date(last.createdAt).toISOString(), last._id.toString()])).toString("base64url") : null;
      return json({ success: true, data: page.map(publicComment), pagination: { hasMore, nextCursor } });
    }),
    POST: endpoint(async (request) => {
      requireSameOrigin(request);
      const body = await readJson(request);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError(400, "评论必须是 JSON 对象");
      const { slug, nickname, content } = body;
      requirePost(slug, findPost);
      if (typeof content !== "string" || !content.trim() || content.length > 1000) throw new ApiError(400, "评论内容需为 1–1000 字的文本");
      if (nickname !== undefined && (typeof nickname !== "string" || nickname.length > 20)) throw new ApiError(400, "昵称需为不超过 20 字的文本");
      const db = await database();
      if (!await acquireCooldown(db, `comment:${clientKey(request)}`, 60)) {
        throw new ApiError(429, "操作太频繁，请一分钟后再试", { "Retry-After": "60" });
      }
      const status = process.env.COMMENTS_REQUIRE_APPROVAL === "false" ? "approved" : "pending";
      const comment = {
        slug, nickname: nickname?.trim() || "匿名游客", content: content.trim(),
        status, createdAt: new Date(),
      };
      const result = await db.collection("comments").insertOne(comment);
      return json({ success: true, data: { ...publicComment({ ...comment, _id: result.insertedId }), status } }, 201);
    }),
  };
}

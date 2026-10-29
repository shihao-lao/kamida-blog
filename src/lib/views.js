import { endpoint, json, requirePost, requireSameOrigin } from "./api-response.js";
import { getPost } from "./posts.js";
import { getInteractionDatabase } from "./mongodb.js";
import { acquireCooldown, getClientKey } from "./interaction-limits.js";

export function createViewsHandlers({ article = false, database = getInteractionDatabase, findPost = getPost, clientKey = getClientKey } = {}) {
  async function counter(context) {
    const slug = article ? (await context.params).slug : "global";
    if (article) requirePost(slug, findPost);
    const db = await database();
    return { db, slug, collection: db.collection(article ? "post_stats" : "visitors"), field: article ? "views" : "totalViews" };
  }
  return {
    GET: endpoint(async (_request, context) => {
      const { collection, slug, field } = await counter(context);
      const doc = await collection.findOne({ _id: slug });
      return json({ success: true, data: { [field]: doc?.[field] ?? 0 } });
    }),
    POST: endpoint(async (request, context) => {
      requireSameOrigin(request);
      const { db, collection, slug, field } = await counter(context);
      const accepted = await acquireCooldown(db, `view:${article ? "post" : "site"}:${slug}:${clientKey(request)}`, 60);
      let doc;
      if (accepted) {
        const now = new Date();
        const update = { $inc: { [field]: 1 }, $set: { updatedAt: now }, $setOnInsert: { createdAt: now } };
        try {
          doc = await collection.findOneAndUpdate({ _id: slug }, update, { upsert: true, returnDocument: "after" });
        } catch (error) {
          if (error.code !== 11000) throw error;
          // Concurrent first visits may race to insert the same counter.
          doc = await collection.findOneAndUpdate({ _id: slug }, update, { returnDocument: "after" });
        }
      } else doc = await collection.findOne({ _id: slug });
      return json({ success: true, data: { [field]: doc?.[field] ?? 0 } });
    }),
  };
}

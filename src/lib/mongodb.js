import { MongoClient } from "mongodb";
import { ApiError } from "./api-response.js";

const cacheKey = Symbol.for("kamida.mongodb");

export async function ensureInteractionIndexes(db) {
  await Promise.all([
    db.collection("comments").createIndex({ slug: 1, status: 1, createdAt: -1, _id: -1 }),
    db.collection("comments").createIndex({ status: 1, createdAt: -1, _id: -1 }),
    db.collection("interaction_limits").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}

export async function getDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new ApiError(503, "互动服务暂未启用");
  let cache = globalThis[cacheKey];
  if (!cache || cache.uri !== uri) {
    if (cache) await cache.client.close();
    const client = new MongoClient(uri, {
      maxPoolSize: 10, minPoolSize: 0, maxIdleTimeMS: 60000,
      serverSelectionTimeoutMS: 5000, waitQueueTimeoutMS: 5000, socketTimeoutMS: 10000,
    });
    cache = { uri, client };
    cache.ready = client.connect().then(() => client.db("kamida-blog")).catch(async (error) => {
      if (globalThis[cacheKey] === cache) delete globalThis[cacheKey];
      await client.close();
      throw error;
    });
    globalThis[cacheKey] = cache;
  }
  return cache.ready;
}

export async function getInteractionDatabase() {
  const db = await getDatabase();
  const cache = globalThis[cacheKey];
  cache.indexes ??= ensureInteractionIndexes(db).catch((error) => {
    delete cache.indexes;
    throw error;
  });
  await cache.indexes;
  return db;
}

export async function closeDatabase() {
  const cache = globalThis[cacheKey];
  delete globalThis[cacheKey];
  if (cache) await cache.client.close();
}

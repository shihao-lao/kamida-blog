import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { MongoClient } from "mongodb";
import { createCommentsHandlers } from "../src/lib/comments.js";
import { createViewsHandlers } from "../src/lib/views.js";
import { acquireCooldown, getClientKey } from "../src/lib/interaction-limits.js";
import { ensureInteractionIndexes } from "../src/lib/mongodb.js";
import { migrateLegacyViews } from "../src/lib/legacy-views.js";

const findPost = (slug) => slug === "published" ? { slug } : null;
const postRequest = (body, headers = {}) => new Request("http://localhost/api/comments", {
  method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
});

test("评论接口在连接数据库前拒绝错误类型、伪造状态、无效分页和不存在文章", async () => {
  let databaseCalls = 0;
  const handlers = createCommentsHandlers({ findPost, database: () => { databaseCalls++; throw new Error("不应连接数据库"); } });
  const base = { slug: "published", content: "评论" };
  for (const value of [null, [], {}, { ...base, slug: { $ne: null } }, { ...base, content: 42 }, { ...base, content: " " }, { ...base, content: "x".repeat(1001) }, { ...base, nickname: [] }, { ...base, nickname: "x".repeat(21) }]) {
    assert.equal((await handlers.POST(postRequest(value))).status, 400);
  }
  assert.equal((await handlers.POST(postRequest({ ...base, slug: "draft" }))).status, 404);
  assert.equal((await handlers.POST(postRequest(base, { Origin: "https://evil.example" }))).status, 403);
  assert.equal((await handlers.POST(postRequest(base, { "Sec-Fetch-Site": "cross-site" }))).status, 403);
  assert.equal((await handlers.POST(postRequest({ ...base, content: 42 }, { Host: "127.0.0.1:3100", Origin: "http://127.0.0.1:3100" }))).status, 400);
  assert.equal((await handlers.POST(postRequest({ ...base, content: "大".repeat(5000) }))).status, 413);
  assert.equal((await handlers.POST(new Request("http://localhost/api/comments", { method: "POST", body: "{", headers: { "Content-Type": "application/json" } }))).status, 400);
  assert.equal((await handlers.POST(new Request("http://localhost/api/comments", { method: "POST", body: "text" }))).status, 415);
  for (const query of ["slug=published&limit=0", "slug=published&limit=51", "slug=published&cursor=invalid", "slug=published&limit=1.5", "slug=../published"]) {
    assert.equal((await handlers.GET(new Request(`http://localhost/api/comments?${query}`))).status, 400);
  }
  assert.equal((await handlers.GET(new Request("http://localhost/api/comments?slug=draft"))).status, 404);
  assert.equal(databaseCalls, 0);
});

test("数据库未配置时互动返回 503，文章不存在时统计先返回 404", async () => {
  const previous = process.env.MONGODB_URI;
  delete process.env.MONGODB_URI;
  try {
    const comments = createCommentsHandlers({ findPost });
    const response = await comments.GET(new Request("http://localhost/api/comments?slug=published"));
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.doesNotMatch(JSON.stringify(await response.json()), /MONGODB_URI|mongodb:\/\//);
    const views = createViewsHandlers({ article: true, findPost });
    assert.equal((await views.GET(null, { params: Promise.resolve({ slug: "missing" }) })).status, 404);
    assert.equal((await views.GET(null, { params: Promise.resolve({ slug: "published" }) })).status, 503);
  } finally {
    if (previous !== undefined) process.env.MONGODB_URI = previous;
  }
});

test("未配置可信代理时伪造转发头不会改变限流身份", () => {
  const previous = { VERCEL: process.env.VERCEL, TRUSTED_IP_HEADER: process.env.TRUSTED_IP_HEADER };
  delete process.env.VERCEL;
  delete process.env.TRUSTED_IP_HEADER;
  try {
    const request = (ip) => new Request("http://localhost", { headers: { "X-Forwarded-For": ip } });
    assert.equal(getClientKey(request("192.0.2.1")), getClientKey(request("192.0.2.2")));
    process.env.TRUSTED_IP_HEADER = "x-forwarded-for";
    assert.notEqual(getClientKey(request("192.0.2.1")), getClientKey(request("192.0.2.2")));
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});

const mongoUri = process.env.TEST_MONGODB_URI;
test("真实 MongoDB：并发限流、独立统计、审核和游标分页", { skip: !mongoUri }, async (context) => {
  assert.match(mongoUri, /^mongodb:\/\/127\.0\.0\.1:\d+\/?$/); // Never touch a deployment database.
  const client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 3000 });
  await client.connect();
  const db = client.db(`kamida_test_${randomUUID().replaceAll("-", "")}`);
  context.after(async () => { await db.dropDatabase(); await client.close(); });
  await ensureInteractionIndexes(db);
  const winners = await Promise.all(Array.from({ length: 20 }, () => acquireCooldown(db, "race", 60)));
  assert.equal(winners.filter(Boolean).length, 1);
  await acquireCooldown(db, "expired", 60, new Date("2020-01-01"));
  assert.equal(await acquireCooldown(db, "expired", 60), true);
  const views = createViewsHandlers({ article: true, database: async () => db, findPost, clientKey: () => "reader" });
  const params = { params: Promise.resolve({ slug: "published" }) };
  const viewResponses = await Promise.all(Array.from({ length: 20 }, () => views.POST(new Request("http://localhost/api/views/published", { method: "POST" }), params)));
  assert.ok(viewResponses.every((response) => response.status === 200));
  assert.equal((await db.collection("post_stats").findOne({ _id: "published" })).views, 1);
  assert.equal(await db.collection("posts").countDocuments(), 0);
  const independentReaders = await Promise.all(Array.from({ length: 10 }, (_, index) => createViewsHandlers({ article: true, database: async () => db, findPost, clientKey: () => `reader-${index}` })
    .POST(new Request("http://localhost/api/views/published", { method: "POST" }), params)));
  assert.ok(independentReaders.every((response) => response.status === 200));
  assert.equal((await db.collection("post_stats").findOne({ _id: "published" })).views, 11);
  const previousApproval = process.env.COMMENTS_REQUIRE_APPROVAL;
  delete process.env.COMMENTS_REQUIRE_APPROVAL;
  context.after(() => {
    if (previousApproval === undefined) delete process.env.COMMENTS_REQUIRE_APPROVAL;
    else process.env.COMMENTS_REQUIRE_APPROVAL = previousApproval;
  });
  const comments = createCommentsHandlers({ database: async () => db, findPost, clientKey: () => "commenter" });
  const submitted = await Promise.all(Array.from({ length: 12 }, () => comments.POST(postRequest({ slug: "published", content: "内容", status: "approved", ip: "fake" }))));
  assert.equal(submitted.filter((response) => response.status === 201).length, 1);
  assert.equal(submitted.filter((response) => response.status === 429).length, 11);
  const limited = submitted.find((response) => response.status === 429);
  assert.equal(limited.headers.get("Retry-After"), "60");
  const pending = await db.collection("comments").findOne({});
  assert.equal(pending.status, "pending");
  assert.equal(pending.ip, undefined);
  let response = await (await comments.GET(new Request("http://localhost/api/comments?slug=published"))).json();
  assert.deepEqual(response.data, []);
  const sameTime = new Date("2026-01-01T00:00:00.000Z");
  await db.collection("comments").insertMany(Array.from({ length: 5 }, (_, index) => ({
    slug: "published", nickname: "匿名", content: `comment-${index}`, createdAt: sameTime, status: "approved", ip: "private",
  })));
  await db.collection("comments").insertOne({ slug: "published", nickname: "旧评论", content: "legacy", createdAt: sameTime });
  await db.collection("comments").insertOne({ slug: "published", content: "拒绝", status: "rejected", createdAt: sameTime });
  const ids = new Set();
  let cursor = null;
  do {
    response = await (await comments.GET(new Request(`http://localhost/api/comments?slug=published&limit=2${cursor ? `&cursor=${cursor}` : ""}`))).json();
    assert.ok(response.data.length <= 2);
    for (const item of response.data) { assert.ok(!ids.has(item._id)); ids.add(item._id); assert.equal(item.ip, undefined); assert.equal(item.status, undefined); }
    cursor = response.pagination.nextCursor;
  } while (cursor);
  assert.equal(ids.size, 6);
  await db.collection("comments").updateOne({ _id: pending._id }, { $set: { status: "approved" } });
  response = await (await comments.GET(new Request("http://localhost/api/comments?slug=published"))).json();
  assert.equal(response.data.length, 7);
  await db.collection("posts").insertMany([
    { slug: "published", views: 100 }, { slug: "second", views: 5 },
    { slug: "../invalid", views: 7 }, { slug: "negative", views: -1 },
  ]);
  await db.collection("post_stats").insertOne({ _id: "second", views: 20 });
  assert.equal(await migrateLegacyViews(db), 2);
  assert.equal(await migrateLegacyViews(db), 2);
  assert.equal((await db.collection("post_stats").findOne({ _id: "published" })).views, 100);
  assert.equal((await db.collection("post_stats").findOne({ _id: "second" })).views, 20);
  assert.equal(await db.collection("posts").countDocuments(), 4);
});

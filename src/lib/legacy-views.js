export async function migrateLegacyViews(db) {
  let count = 0;
  for await (const post of db.collection("posts").find({}, { projection: { slug: 1, views: 1 } })) {
    if (typeof post.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) continue;
    if (!Number.isSafeInteger(post.views) || post.views < 0) continue;
    await db.collection("post_stats").updateOne({ _id: post.slug }, {
      $max: { views: post.views }, $setOnInsert: { createdAt: new Date() },
    }, { upsert: true });
    count++;
  }
  return count;
}

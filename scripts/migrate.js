/**
 * Migration script: Import markdown posts and profile data to MongoDB
 *
 * Usage:
 *   node scripts/migrate.js          # Execute migration
 *   node scripts/migrate.js --dry-run # Preview mode (no writes)
 */

import { MongoClient } from "mongodb";
import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";
import { getAllPosts, getPost } from "../src/lib/posts.js";

const DRY_RUN = process.argv.includes("--dry-run");

nextEnv.loadEnvConfig(process.cwd());

const uri = process.env.MONGODB_URI;
if (!uri && !DRY_RUN) {
  console.error("❌ Error: MONGODB_URI not found in .env.local");
  process.exit(1);
}

const PERSON_DATA_PATH = path.join(process.cwd(), "public", "personData.json");

async function migrate() {
  const client = DRY_RUN ? null : new MongoClient(uri);

  try {
    if (client) await client.connect();
    const db = client?.db("kamida-blog");

    // ─── Migrate Posts ───────────────────────────────────────
    console.log("📝 Migrating posts...");
    const metadata = getAllPosts({ includeDrafts: true });
    const posts = [];

    for (const { slug } of metadata) {
      const post = {
        ...getPost(slug, { includeDrafts: true }),
        updatedAt: new Date(),
      };

      posts.push(post);
      console.log(`  📄 ${slug} (${post.title})`);
    }

    console.log(`\n  Total: ${posts.length} posts`);

    if (!DRY_RUN) {
      const postsCollection = db.collection("posts");
      for (const post of posts) {
        await postsCollection.updateOne(
          { slug: post.slug },
          { $set: post, $setOnInsert: { createdAt: new Date() } },
          { upsert: true }
        );
      }
      console.log(`  ✅ Inserted/updated ${posts.length} posts`);
    } else {
      console.log("  ⏭️  Dry run — no writes");
    }

    // ─── Migrate Profile ─────────────────────────────────────
    console.log("\n👤 Migrating profile...");
    const personData = JSON.parse(fs.readFileSync(PERSON_DATA_PATH, "utf8"));
    const profile = {
      name: personData.data.name || "kamida",
      realName: personData.data.realName || "",
      age: personData.data.age || 0,
      avatar: personData.data.avatar || "/img/avatar.jpg",
      bio: personData.data.bio || "",
      motto: "热爱技术的前端开发者，喜欢分享学习心得和技术见解。",
      interests: personData.data.interests || [],
      contact: personData.data.contact || {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    console.log(`  📋 Name: ${profile.name}`);
    console.log(`  📋 Bio: ${profile.bio}`);

    if (!DRY_RUN) {
      const profilesCollection = db.collection("profiles");
      await profilesCollection.updateOne(
        { name: profile.name },
        { $set: profile },
        { upsert: true }
      );
      console.log("  ✅ Inserted/updated profile");
    } else {
      console.log("  ⏭️  Dry run — no writes");
    }

    // ─── Summary ─────────────────────────────────────────────
    console.log("\n" + "=".repeat(40));
    if (DRY_RUN) {
      console.log("🔍 Dry run complete. No data was written.");
      console.log("   Run without --dry-run to execute migration.");
    } else {
      console.log("🎉 Migration complete!");
      console.log(`   Posts: ${posts.length}`);
      console.log("   Profile: 1");
    }
  } catch (error) {
    console.error("❌ Migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    await client?.close();
  }
}

migrate();

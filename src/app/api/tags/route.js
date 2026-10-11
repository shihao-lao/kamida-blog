import { NextResponse } from "next/server";
import { getPublishedPosts } from "@/lib/posts";

export async function GET() {
  try {
    const posts = await getPublishedPosts();

    const tagSet = new Set();

    posts.forEach((post) => {
      post.tags.forEach((tag) => tagSet.add(tag));
      // Also add category as a tag
      if (post.category) {
        tagSet.add(post.category);
      }
    });

    const tags = Array.from(tagSet).sort();
    return NextResponse.json({ success: true, data: tags });
  } catch (error) {
    console.error("API Error /api/tags:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

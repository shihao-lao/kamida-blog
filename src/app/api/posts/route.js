import { NextResponse } from "next/server";
import { getPublishedPosts, getPostBySlug } from "@/lib/posts";
import { filterPosts } from "@/lib/post-filters";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const post = await getPostBySlug(slug);
      if (!post) {
        return NextResponse.json(
          { success: false, error: "Post not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, data: post });
    }

    const posts = await getPublishedPosts();
    const data = filterPosts(posts, {
      q: searchParams.get("q") ?? "",
      category: searchParams.get("category") ?? "",
      tag: searchParams.get("tag") ?? "",
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("API Error /api/posts:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

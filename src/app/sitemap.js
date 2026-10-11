import { getAllPosts } from "@/lib/posts";
import { siteUrl } from "@/lib/site";

export default function sitemap() {
  return [
    { url: siteUrl },
    { url: `${siteUrl}/about` },
    ...getAllPosts().map((post) => ({
      url: `${siteUrl}/posts/${post.slug}`,
      lastModified: `${post.updated}T00:00:00+08:00`,
    })),
  ];
}

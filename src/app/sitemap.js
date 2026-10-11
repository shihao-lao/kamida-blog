import { getPublishedPosts } from "@/lib/posts";
import { siteUrl } from "@/lib/site";

export const revalidate = 60;

export default async function sitemap() {
  const posts = await getPublishedPosts();
  return [
    { url: siteUrl },
    { url: `${siteUrl}/about` },
    ...posts.map((post) => ({
      url: `${siteUrl}/posts/${post.slug}`,
      lastModified: `${post.updated}T00:00:00+08:00`,
    })),
  ];
}

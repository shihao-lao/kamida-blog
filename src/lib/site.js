export const siteUrl = (process.env.SITE_URL || "https://kamida-blog.vercel.app").replace(/\/$/, "");
export const siteName = "Kamida Blog";
export const siteDescription = "记录 JavaScript、React、Next.js 与前端工程实践的个人技术博客。";

export function getPostMetadata(post) {
  const url = `${siteUrl}/posts/${post.slug}`;
  return {
    title: post.title, description: post.excerpt, keywords: post.tags,
    alternates: { canonical: url },
    openGraph: {
      title: post.title, description: post.excerpt, url, siteName,
      type: "article", locale: "zh_CN",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: siteName }],
      publishedTime: `${post.date}T00:00:00+08:00`, modifiedTime: `${post.updated}T00:00:00+08:00`, tags: post.tags,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.excerpt, images: ["/opengraph-image"] },
  };
}

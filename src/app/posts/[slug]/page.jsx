import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getAllPosts, getPostBySlug } from "@/lib/posts";
import ViewCounter from "@/components/ViewCounter";
import CommentSection from "@/components/CommentSection";
import { renderMarkdown } from "@/lib/markdown";
import { getSavedSummary } from "@/lib/summary";
import { getPostMetadata } from "@/lib/site";
import summaries from "@/generated/summaries.json";

export const dynamicParams = false;
export const revalidate = 60;

export function generateStaticParams() {
  return getAllPosts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  return getPostMetadata(post);
}

function AISummaryPanel({ post }) {
  const summary = getSavedSummary(post, summaries);
  return (
    <div className="ai-glass-card p-6">
      <h2 className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>
        {summary ? "AI 总结" : "文章摘要"}
      </h2>
      <p className="mt-4 text-sm leading-7" style={{ color: "var(--text-secondary)" }}>
        {summary?.summary || post.excerpt}
      </p>
      {summary?.highlights.length > 0 && (
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7" style={{ color: "var(--text-secondary)" }}>
          {summary.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
        </ul>
      )}
      {post.tags.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {post.tags.map((tag) => <span key={tag} className="glass-tag text-xs px-2 py-1 rounded-full">{tag}</span>)}
        </div>
      )}
    </div>
  );
}

export default async function PostPage({ params }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  const htmlContent = renderMarkdown(post.content);

  const backgroundImages = [
    "/img/text1.jpg",
    "/img/text2.jpg",
    "/img/text3.jpg",
    "/img/text4.jpg",
  ];

  const sum = slug.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const randomBackground = backgroundImages[sum % backgroundImages.length];

  return (
    <div className="article-page min-h-screen py-16 relative overflow-hidden">
      <div className="fixed inset-0 z-0">
        <div
          className="absolute inset-0"
          style={{
            opacity: 'var(--bg-image-opacity)',
          }}
        >
          <Image
            src={randomBackground}
            alt="文章背景"
            fill
            priority
            sizes="100vw"
            quality={80}
            className="object-cover object-center"
            style={{
              filter: 'var(--bg-image-filter)',
              transform: 'scale(1.05)',
            }}
          />
        </div>
        <div
          className="absolute inset-0"
          style={{
            background: 'var(--bg-image-gradient)',
          }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 relative z-10">
        {/* 返回首页链接 */}
        <div className="mb-8 text-left">
          <Link
            href="/"
            className="inline-flex items-center font-medium transition-colors page-link"
          >
            <span className="mr-1">←</span> 返回首页
          </Link>
        </div>

        {/* 文章头部 */}
        <header className="mb-12 text-center">
          <h1
            className="text-3xl md:text-5xl font-extrabold mb-6 tracking-tight leading-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {post.title}
          </h1>

          <div className="flex justify-center items-center space-x-4 text-sm" style={{ color: 'var(--text-tertiary)' }}>
            {post.date && (
              <time dateTime={post.date} className="flex items-center">
                <span className="mr-1">📅</span> {post.date}
              </time>
            )}
            {post.category && (
              <Link href={`/?category=${encodeURIComponent(post.category)}`}
                className="px-2 py-1 rounded-full text-xs font-semibold"
                style={{
                  background: 'var(--brand-primary-light)',
                  color: 'var(--brand-primary)',
                }}
              >
                {post.category}
              </Link>
            )}
            <ViewCounter slug={post.slug} type="article" />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <article className="lg:col-span-8">
            <div
              className="article-glass p-6 md:p-12"
            >
              <div
                className="prose prose-lg max-w-none"
                style={{ color: 'var(--text-primary)' }}
                dangerouslySetInnerHTML={{ __html: htmlContent }}
              />
            </div>
          </article>

          <aside className="lg:col-span-4 self-start lg:sticky lg:top-8 space-y-6">
            <AISummaryPanel post={post} />
            <CommentSection key={post.slug} slug={post.slug} />
          </aside>
        </div>

        {/* 底部版权信息 */}
        <div
          className="mt-10 border-t pt-6 text-center text-sm"
          style={{ borderColor: 'var(--border-primary)', color: 'var(--text-tertiary)' }}
        >
          <p>本文由AI辅助生成，仅供学习参考。</p>
          <p>感谢阅读！</p>
        </div>
      </div>
    </div>
  );
}


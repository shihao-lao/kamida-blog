import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Sparkles } from "lucide-react";
import { getAllPosts, getPostBySlug } from "@/lib/posts";
import ViewCounter from "@/components/ViewCounter";
import CommentSection from "@/components/CommentSection";
import { renderMarkdown } from "@/lib/markdown";
import { getSavedSummary } from "@/lib/summary";
import { getPostMetadata } from "@/lib/site";
import summaries from "@/generated/summaries.json";
import styles from "./post.module.css";

export const dynamicParams = false;
export const revalidate = 60;

// Keep the original slug-to-artwork mapping. Narrower frames move left-hand subjects away from the title.
const artwork = [
  { src: "/img/text1.jpg", width: 62 },
  { src: "/img/text2.jpg", width: 76 },
  { src: "/img/text3.jpg", width: 83 },
  { src: "/img/text4.jpg", width: 58 },
];

function ArticleBackdrop({ slug }) {
  const hash = [...slug].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const { src, width } = artwork[hash % artwork.length];
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <div className={styles.frame} style={{ "--art-width": `${width}%` }}>
        <Image src={src} alt="" width={2560} height={1440} preload
          sizes={`(max-width: 740px) 100vw, (min-width: 1680px) 1400px, ${width}vw`} />
      </div>
    </div>
  );
}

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
    <div className="reading-panel p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Sparkles size={19} />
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
          {post.tags.map((tag) => <Link key={tag} href={`/?tag=${encodeURIComponent(tag)}#articles`} className="topic">#{tag}</Link>)}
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

  return (
    <div className={styles.page}>
      <ArticleBackdrop slug={slug} />
      <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
        <header className={styles.heading}>
          <Link href="/#articles" className={`${styles.back} inline-flex items-center gap-2 font-medium page-link`}>
            <ArrowLeft size={17} aria-hidden="true" />
            <span className="max-[480px]:sr-only">返回文章列表</span>
          </Link>
          <h1 className="text-balance font-extrabold tracking-tight leading-tight">
            {post.title}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-text-secondary">
            <time dateTime={post.date} className="flex items-center gap-2 tabular-nums">
              <CalendarDays size={16} /> {post.date}
            </time>
            <Link href={`/?category=${encodeURIComponent(post.category)}#articles`} className="topic">
              {post.category}
            </Link>
            <ViewCounter slug={post.slug} type="article" />
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <article className="reading-panel lg:col-span-8 min-w-0 p-5 sm:p-8 md:p-10">
            <div className="prose" dangerouslySetInnerHTML={{ __html: htmlContent }} />
          </article>
          <aside className="lg:col-span-4 min-w-0 self-start space-y-6">
            <AISummaryPanel post={post} />
            <CommentSection key={post.slug} slug={post.slug} />
          </aside>
        </div>

        <div className="mt-10 text-center text-sm text-text-tertiary">
          <p>本文由AI辅助生成，仅供学习参考。</p>
          <p>感谢阅读！</p>
        </div>
      </div>
    </div>
  );
}

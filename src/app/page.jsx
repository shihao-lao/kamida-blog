import Image from "next/image";
import Link from "next/link";
import ProjectLab from "@/components/ProjectLab";
import { getPublishedPosts } from "@/lib/posts";
import MottoCarousel from "@/components/MottoCarousel";
import ViewCounter from "@/components/ViewCounter";
import PostBrowser from "@/components/PostBrowser";
import TechHero from "@/components/TechHero";
import "./home.css";
import "./tech.css";

export const metadata = { alternates: { canonical: "/" } };
export const revalidate = 60;

export default async function HomePage() {
  const posts = await getPublishedPosts({ includeOutline: true });

  return (
    <div className="home">
      <TechHero />
      <ProjectLab />

      <section id="articles" className="site-width" aria-labelledby="article-browser-title">
        <PostBrowser posts={posts} />
      </section>

      <aside className="site-width home-author" aria-label="博主信息">
        <Link href="/about">
          <Image src="/img/avatar.jpg" alt="" width={40} height={40} />
          Kamida
        </Link>
        <a className="mobile-juejin" href="https://juejin.cn/user/3994957074930676" target="_blank" rel="noopener noreferrer">稀土掘金</a>
        <a className="mobile-github" href="https://github.com/shihao-lao" target="_blank" rel="noopener noreferrer">GitHub</a>
        <MottoCarousel />
        <ViewCounter slug="global" type="page" />
      </aside>
    </div>
  );
}

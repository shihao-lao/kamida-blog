import Link from "next/link";
import Image from "next/image";
import { getPublishedPosts } from "@/lib/posts";
import Footer from "@/components/Footer";
import MottoCarousel from "@/components/MottoCarousel";
import ViewCounter from "@/components/ViewCounter";
import PostBrowser from "@/components/PostBrowser";

export const metadata = { alternates: { canonical: "/" } };
export const revalidate = 60;

export default async function HomePage() {
  const posts = await getPublishedPosts();
  const safePosts = posts || [];

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* 欢迎标题 */}
      <div className="container px-4 md:px-6 pt-16">
        <div className="text-center animate-fadeIn">
          <h1
            className="text-3xl md:text-4xl font-bold mb-2"
            style={{ color: 'var(--text-primary)' }}
          >
            欢迎来到Kamida的个人博客
          </h1>
        </div>
      </div>

      {/* 主要内容区域 */}
      <div className="container px-4 md:px-6 pt-16">
        {/* 博主信息和标题 */}
        <div className="text-center md:text-left md:pl-40 mb-8 animate-fadeIn">
          <h2
            className="text-3xl md:text-4xl font-bold mb-2"
            style={{ color: 'var(--text-primary)' }}
          >
            Blogger
          </h2>
          <div className="relative inline-block">
            <div
              className="absolute inset-0 rounded-full transform -rotate-2 scale-105"
              style={{ background: 'var(--brand-primary-light)' }}
            ></div>
            <p
              className="relative py-2 px-6 rounded-full shadow-sm"
              style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}
            >
              Start blogging your day!
            </p>
          </div>
        </div>

        {/* 侧边栏导航和主内容区 */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* 左侧导航 */}
          <div className="lg:w-1/4 animate-leftIn">
            <div
              className="rounded-xl py-10 sticky top-4"
              style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-primary)',
              }}
            >
              <div className="flex items-center justify-between gap-4 mb-6 px-4">
                {/* 左侧头像区域 */}
                <div className="flex-shrink-0">
                  <Image
                    src="/img/avatar.jpg"
                    alt="博主头像"
                    className="object-cover rounded-full"
                    width={120}
                    height={120}
                  />
                </div>

                {/* 右侧路由跳转 */}
                <div className="flex-grow flex flex-col items-end space-y-3">
                  <Link
                    href="/"
                    className="font-medium transition-colors sidebar-link"
                  >
                    首页
                  </Link>
                  <Link
                    href="/about"
                    className="font-medium transition-colors sidebar-link"
                  >
                    关于我
                  </Link>
                </div>
              </div>

              {/* 座右铭轮播 */}
              <div className="px-4">
                <MottoCarousel />
              </div>

              {/* 社交媒体链接 */}
              <div className="mb-6 px-4">
                <div
                  className="text-sm font-bold mb-3 uppercase tracking-wider"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Social
                </div>
                <div className="space-y-2">
                  <a
                    href="https://github.com/shihao-lao"
                    className="flex items-center gap-3 p-2 rounded-lg transition-all sidebar-link"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="w-6 h-6 flex items-center justify-center">🔗</span>
                    <span className="text-sm">GitHub</span>
                  </a>
                  <a
                    href="https://juejin.cn/user/3994957074930676"
                    className="flex items-center gap-3 p-2 rounded-lg transition-all sidebar-link"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="w-6 h-6 flex items-center justify-center">🐦</span>
                    <span className="text-sm">稀土掘金</span>
                  </a>
                </div>
              </div>

              {/* 访问量 */}
              <div className="px-4 pt-2 border-t" style={{ borderColor: 'var(--border-primary)' }}>
                <div className="flex items-center justify-center py-3">
                  <ViewCounter slug="global" type="page" />
                </div>
              </div>
            </div>
          </div>

          {/* 右侧主内容区 */}
          <div className="lg:w-3/4 min-w-0 animate-rightIn">
            <PostBrowser posts={safePosts} />
          </div>
        </div>
      </div>

      {/* 页脚组件 */}
      <Footer />
    </div>
  );
}


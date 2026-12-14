"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Github } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

export default function Header() {
  const pathname = usePathname();
  const home = pathname === "/";
  const [section, setSection] = useState("top");
  useEffect(() => {
    if (!home) return;
    function update() {
      const current = ["articles", "projects"].find(id => document.getElementById(id)?.getBoundingClientRect().top <= 110);
      setSection(current || "top");
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [home]);
  const current = home ? section : pathname === "/about" ? "about" : "articles";

  return (
    <header className="navbar">
      <div className="navbar-content">
        <Link href="/" className="site-brand" aria-label="Kamida 博客首页">
          <svg viewBox="0 0 44 38" width="40" fill="none" aria-hidden="true">
            <path fill="currentColor" d="M13 6h6v11L30 6h8L24 19l10 13h-8l-7-10v10h-6z"/>
            <path stroke="#59bcff" strokeWidth="2.2" d="M10 17C-16 42 33 20 41 7c3-5-4-4-8-3" strokeLinecap="round"/>
            <circle cx="37" cy="12" r="2.5" fill="#8adeff"/>
          </svg>
          Kamida
        </Link>
        <nav className="flex items-center" aria-label="主导航">
          {[["top", "首页"], ["projects", "项目"], ["articles", "文章"]].map(([id, name]) => (
            <Link key={id} href={home ? `#${id}` : id === "top" ? "/" : `/#${id}`}
              className="navbar-link" aria-current={current === id ? "location" : undefined}>
              {name}
            </Link>
          ))}
          <Link href="/about" className="navbar-link" aria-current={current === "about" ? "page" : undefined}>关于我</Link>
        </nav>
        <div className="flex items-center">
          <a className="site-juejin" href="https://juejin.cn/user/3994957074930676" target="_blank" rel="noopener noreferrer">
            稀土掘金 <ArrowUpRight size={16} />
          </a>
          <a className="site-github" href="https://github.com/shihao-lao" target="_blank" rel="noopener noreferrer">
            <Github size={17} /> GitHub
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

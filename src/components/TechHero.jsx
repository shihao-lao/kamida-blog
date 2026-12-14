"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Dna, Globe2, Orbit, Pause, Play, Pointer, RotateCcw, X, CodeXml } from "lucide-react";
import { technologies, TechName } from "./Technology";
import { createScene } from "./tech-scene";

const shapes = [["球体", Globe2], ["螺旋", Dna], ["星环", Orbit]];
const ticker = [10, 4, 0, 9, 14, 8, 5, 7, 3, 17, 2, 21, 1];

// The orbit has a back and front arc so it can thread between the letters.
function Signature() {
  return (
    <svg className="kamida-signature" viewBox="0 0 489 98" aria-hidden="true">
      <defs>
        <path id="kamida-a" fillRule="evenodd" d="M29 26h10q13 0 19 8v-7h17v63H58v-7q-6 8-19 8H29Q0 91 0 63v-9Q0 26 29 26Zm4 15q-15 0-15 14v7q0 14 15 14h9q16 0 16-14v-7q0-14-16-14Z" />
        <g id="kamida-letters" transform="translate(6 0) skewX(-4)">
          <path d="M0 7h19v33L55 7h25L37 46l45 44H56L19 54v36H0z" />
          <use href="#kamida-a" x="80" />
          <path d="M166 90V27h17v7q6-8 19-8h6q13 0 20 10 7-10 22-10h6q25 0 25 26v38h-18V55q0-14-12-14h-6q-13 0-13 14v35h-17V55q0-14-12-14h-6q-13 0-13 14v35zM293 27h18v63h-18z" />
          <use href="#kamida-a" x="322" />
          <path d="M380 4h17v41h-17z" />
          <use href="#kamida-a" x="407" />
        </g>
        <path id="kamida-arc" pathLength="1" d="M101 103C258 123 552 38 503 -2C486 -16 426 -12 362 -5" />
        <linearGradient id="kamida-light">
          <stop stopColor="var(--aqua)" stopOpacity="0" />
          <stop offset=".8" stopColor="var(--aqua)" />
          <stop offset="1" stopColor="var(--aqua)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <use href="#kamida-arc" className="signature-arc" />
      <use href="#kamida-letters" fill="currentColor" />
      <use href="#kamida-letters" className="signature-flash" />
      <path fill="var(--aqua)" d="M307 -5Q309 7 322 9Q309 11 307 24Q305 11 292 9Q305 7 307 -5" />
      <use href="#kamida-arc" className="signature-arc" strokeDasharray=".55 1" />
      <use href="#kamida-arc" className="signature-trail" />
      <circle cx="499" cy="23" r="6" fill="var(--aqua)" />
    </svg>
  );
}

export default function TechHero() {
  const stage = useRef(null);
  const scene = useRef(null);
  const [mode, setMode] = useState(0);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    scene.current = createScene(stage.current);
    return () => scene.current?.destroy();
  }, []);
  useEffect(() => {
    scene.current?.update(mode, paused || !!active);
  }, [mode, paused, active]);

  return (
    <section className="tech-hero" aria-label="我的技术栈" data-paused={paused}
      onKeyDown={event => { if (event.key === "Escape") setActive(null); }}>
      <div className="site-width hero-layout">
        <div className="hero-copy">
          <h1>
            <span className="hero-intro">你好，我是 <span className="sr-only">Kamida</span><Signature /></span>
            <span className="hero-focus">专注前端与 <em>AI Agent</em></span>
          </h1>
          <p>我用 React 和 Next.js 开发 Web 应用，参与过多智能体对话平台的前端开发，也用 LangChain 搭建了 AI 面试知识库。</p>
          <div className="hero-actions">
            <a href="#projects" className="explore">查看项目 <ArrowRight size={18} /></a>
            <a href="#articles"><CodeXml size={19} /> 技术文章</a>
          </div>
        </div>
        <div className="tech-view">
          <div ref={stage} className="tech-stage" role="group" aria-label="3D 技术栈，拖动旋转，点击查看技术说明">
            <canvas aria-hidden="true" />
            {technologies.map(item => (
              <button key={item[0]} type="button" className="tech-tag" aria-pressed={item === active}
                onClick={() => setActive(item === active ? null : item)}>
                <TechName item={item} />
              </button>
            ))}
          </div>
          {active && (
            <div className="tech-note" role="region" aria-label="技术说明" aria-live="polite">
              <TechName item={active} />
              <button type="button" aria-label="关闭技术说明" onClick={() => setActive(null)}><X size={18} /></button>
              <p>{active[3]}</p>
              {active[4] && <Link href={`/posts/${active[4]}`}>阅读相关文章 <ArrowUpRight size={15} /></Link>}
            </div>
          )}
          <div className="stage-tools">
            <span><Pointer size={15} /> 拖动旋转，点击查看</span>
            <div role="group" aria-label="技术栈形态">
              {shapes.map(([name, Icon], i) => (
                <button key={name} type="button" aria-pressed={mode === i}
                  onClick={() => { setActive(null); setMode(i); }}>
                  <Icon size={16} />{name}
                </button>
              ))}
              <button type="button" className="motion-toggle" aria-label={paused ? "播放动画" : "暂停动画"}
                onClick={() => setPaused(!paused)}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>
              <button type="button" className="motion-toggle" aria-label="重播开场" title="重播开场"
                onClick={() => {
                  setActive(null);
                  setPaused(false);
                  setMode(0);
                  scene.current?.replay();
                }}><RotateCcw size={16} /></button>
            </div>
          </div>
        </div>
      </div>
      <div className="tech-tape" aria-hidden="true">
        {[0, 1].map(copy => (
          <div key={copy}>
            {ticker.map(index => <TechName key={index} item={technologies[index]} />)}
          </div>
        ))}
      </div>
    </section>
  );
}

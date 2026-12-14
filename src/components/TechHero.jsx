"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Dna, Globe2, Orbit, Pause, Play, Pointer, X, CodeXml } from "lucide-react";
import { technologies, TechName } from "./Technology";
import { createScene } from "./tech-scene";

const shapes = [["球体", Globe2], ["螺旋", Dna], ["星环", Orbit]];
const ticker = [10, 4, 0, 9, 14, 8, 5, 7, 3, 17, 2, 21, 1];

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
            <span>你好，我是 <em>Kamida</em></span>
            <span>专注前端与 <em>AI Agent</em></span>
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

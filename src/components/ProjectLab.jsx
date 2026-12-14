"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, Bot, BrainCircuit, CircleStop, Play, RotateCcw } from "lucide-react";

const reply = "浏览器收到一段，就显示一段。点击停止，可以中断这次模拟回复。";
function StreamDemo() {
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setCount(count + 1);
      if (count + 1 === reply.length) setPlaying(false);
    }, 135);
    return () => clearTimeout(timer);
  }, [playing, count]);
  const done = count === reply.length;
  return (
    <>
      <p className="demo-screen">{count ? reply.slice(0, count) : "流式回复是怎么显示的？"}{playing && <i />}</p>
      <button onClick={() => {
        if (done) setCount(0);
        setPlaying(!playing);
      }}>
        {playing ? <CircleStop /> : done ? <RotateCcw /> : <Play />}
        {playing ? "停止生成" : done ? "重新演示" : count ? "继续生成" : "模拟流式回复"}
      </button>
    </>
  );
}

const pipeline = [
  ["提问", "用户提问「如何让回答参考我的笔记？」"],
  ["检索", "从知识库找出与问题相关的笔记片段。"],
  ["生成", "把问题和片段一起交给模型，生成有资料依据的回答。"],
];

function RetrievalDemo() {
  const [step, setStep] = useState(0);
  return (
    <>
      <p key={step} className="demo-screen" aria-live="polite">{pipeline[step][1]}</p>
      <div className="rag-steps" role="group" aria-label="RAG 流程演示">
        {pipeline.map(([label], i) => (
          <button key={label} aria-pressed={step === i} onClick={() => setStep(i)}>{label}</button>
        ))}
      </div>
    </>
  );
}

function TimingDemo() {
  const [sample, setSample] = useState(null);
  function measure() {
    const [page] = performance.getEntriesByType("navigation");
    const paint = performance.getEntriesByName("first-contentful-paint")[0];
    setSample([["首字节", page?.responseStart], ["首次内容绘制", paint?.startTime]]);
  }
  return (
    <>
      <div className="demo-screen" aria-live="polite">
        {!sample ? "读取当前页面的首字节时间和首次内容绘制时间。" : sample.map(([label, value]) => (
          <div className="timing" key={label}>{label}<strong>{value ? Math.round(value) + " ms" : "暂无数据"}</strong></div>
        ))}
      </div>
      <button onClick={measure}><Activity /> 读取页面性能</button>
    </>
  );
}

export default function ProjectLab() {
  return (
    <section className="site-width projects" id="projects" aria-labelledby="projects-heading">
      <h2 id="projects-heading">项目<span>实践</span></h2>
      <div className="project-grid">
        <div className="lab">
          <Bot />
          <h3>多智能体对话平台</h3>
          <small>Next.js · TypeScript · SSE</small>
          <StreamDemo />
        </div>
        <div className="lab">
          <BrainCircuit />
          <h3>AI 面试知识库</h3>
          <small>LangChain · RAG · ChatOpenAI</small>
          <RetrievalDemo />
        </div>
        <div className="lab">
          <Activity />
          <h3><a href="https://github.com/shihao-lao/web-vitals" target="_blank" rel="noopener noreferrer">Web 前端监控 SDK <ArrowUpRight size={17} /></a></h3>
          <small>PerformanceObserver · Web Vitals</small>
          <TimingDemo />
        </div>
      </div>
    </section>
  );
}

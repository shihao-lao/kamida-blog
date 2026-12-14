"use client";

import { useState, useEffect, useCallback } from "react";

const MOTTOS = [
  "代码改变世界，你改变代码。",
  "每一行代码都是进步的脚印。",
  "Bug 是成长的阶梯，不是绊脚石。",
  "今天学到的，就是明天的竞争力。",
  "保持热爱，奔赴下一场山海。",
  "不要怕慢，只怕站。",
  "技术的深度，来自不断的探索。",
  "你的坚持，终将美好。",
];

const INTERVAL = 4000;

export default function MottoCarousel() {
  const [index, setIndex] = useState(0);

  const next = useCallback(() => {
    setIndex((prev) => (prev + 1) % MOTTOS.length);
  }, []);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer;
    const update = () => {
      clearInterval(timer);
      if (!motion.matches) timer = setInterval(next, INTERVAL);
    };
    update();
    motion.addEventListener("change", update);
    return () => {
      clearInterval(timer);
      motion.removeEventListener("change", update);
    };
  }, [next]);

  return <button type="button" onClick={next} title="点击切换座右铭">「{MOTTOS[index]}」</button>;
}

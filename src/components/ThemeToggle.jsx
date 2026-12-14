"use client";

import { useTheme } from "@/context/ThemeContext";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  return (
    <button type="button" onClick={toggleTheme} aria-label={dark ? "切换到浅色模式" : "切换到深色模式"}
      className="p-2 border border-border-primary bg-bg-secondary text-text-primary hover:text-brand-primary">
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

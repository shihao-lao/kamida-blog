'use client';

import { createContext, useContext, useSyncExternalStore } from 'react';

const ThemeContext = createContext(null);
const THEME_STORAGE_KEY = 'theme';

function getStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'dark' || stored === 'light' ? stored : null;
  } catch {
    return null;
  }
}

function resolveTheme() {
  return getStoredTheme() ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}

function getSnapshot() {
  return document.documentElement.dataset.theme || resolveTheme();
}

function getServerSnapshot() {
  return 'light';
}

function subscribe(listener) {
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const synchronize = () => { applyTheme(resolveTheme()); listener(); };
  const handleSystemChange = () => { if (!getStoredTheme()) synchronize(); };
  const handleStorage = (event) => { if (event.key === THEME_STORAGE_KEY || event.key === null) synchronize(); };
  applyTheme(resolveTheme());
  window.addEventListener('blog-theme-change', listener);
  window.addEventListener('storage', handleStorage);
  mediaQuery.addEventListener('change', handleSystemChange);
  return () => {
    window.removeEventListener('blog-theme-change', listener);
    window.removeEventListener('storage', handleStorage);
    mediaQuery.removeEventListener('change', handleSystemChange);
  };
}

function toggleTheme() {
  const nextTheme = getSnapshot() === 'light' ? 'dark' : 'light';
  applyTheme(nextTheme);
  try { localStorage.setItem(THEME_STORAGE_KEY, nextTheme); } catch {}
  window.dispatchEvent(new Event('blog-theme-change'));
}

export function ThemeProvider({ children }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
}

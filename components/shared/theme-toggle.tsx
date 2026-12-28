"use client";

import { Moon, Sun } from "lucide-react";

const THEME_STORAGE_KEY = "theme";

export function ThemeToggle() {
  const handleToggle = () => {
    const root = document.documentElement;
    const nextTheme = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = nextTheme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage errors (e.g., restricted browsing mode)
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="تبديل المظهر بين الداكن والفاتح"
      title="تبديل المظهر"
      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-foreground-muted/20 bg-surface-card text-foreground transition-colors duration-150 hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/60"
    >
      <Sun
        size={20}
        aria-hidden="true"
        className="theme-icon-sun text-yellow-400 fill-yellow-400"
      />
      <Moon
        size={20}
        aria-hidden="true"
        className="theme-icon-moon text-foreground fill-foreground"
      />
    </button>
  );
}

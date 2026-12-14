"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

function subscribeTheme(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener("ace-theme-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("ace-theme-change", callback);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  return localStorage.getItem("ace-theme") === "light" ? "light" : "dark";
}

function getServerSnapshot(): "dark" | "light" {
  return "dark";
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem("ace-theme", next);
    document.documentElement.setAttribute("data-theme", next);
    window.dispatchEvent(new Event("ace-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className="inline-flex items-center gap-1.5 rounded-full aura-glass px-3 py-1.5 text-xs font-medium transition hover:border-cyan-400/50 cursor-pointer"
    >
      {theme === "dark" ? (
        <>
          <Sun className="h-3.5 w-3.5 text-cyan-400" />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon className="h-3.5 w-3.5 text-indigo-500" />
          <span>Dark</span>
        </>
      )}
    </button>
  );
}

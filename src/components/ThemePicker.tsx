"use client";
import { useEffect, useState } from "react";

const THEMES = [
  { id: "graphite", name: "Graphite", bg: "#0e0e0f", accent: "#ff9a4d" },
  { id: "midnight", name: "Midnight", bg: "#090d16", accent: "#9cc4ff" },
  { id: "turf", name: "Turf", bg: "#0c120f", accent: "#e9e4c1" },
  { id: "plum", name: "Plum", bg: "#110c15", accent: "#e6b3f2" },
  { id: "daylight", name: "Daylight", bg: "#f4f6f9", accent: "#1d4ed8" },
] as const;

export default function ThemePicker() {
  const [theme, setTheme] = useState("graphite");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme || "graphite");
  }, []);
  const pick = (id: string) => {
    setTheme(id);
    if (id === "graphite") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = id;
    try { localStorage.setItem("tm-theme-v2", id); } catch {}
  };
  const cur = THEMES.find((t) => t.id === theme);
  return (
    <div className="themes">
      <span>Theme: {cur?.name}</span>
      <div className="theme-row" role="group" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t.id} className="theme-btn" aria-pressed={theme === t.id} aria-label={t.name} title={t.name}
            style={{ ["--sw-bg" as string]: t.bg, ["--sw-accent" as string]: t.accent }}
            onClick={() => pick(t.id)}
          />
        ))}
      </div>
    </div>
  );
}

"use client";
import { useState, type ReactNode } from "react";

export default function ClubTabs({ tabs, panels }: { tabs: { id: string; label: string }[]; panels: Record<string, ReactNode> }) {
  const [tab, setTab] = useState(tabs[0].id);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const n = (i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    setTab(tabs[n].id);
    (e.currentTarget.parentElement?.children[n] as HTMLElement | undefined)?.focus();
  };
  return (
    <div className="stack" style={{ marginTop: 0 }}>
      <div className="tabs" role="tablist" aria-label="Club sections">
        {tabs.map((t, i) => (
          <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} tabIndex={tab === t.id ? 0 : -1} onClick={() => setTab(t.id)} onKeyDown={(e) => onKey(e, i)}>{t.label}</button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={tab !== t.id} className="stack" style={{ marginTop: 20 }}>
          {panels[t.id]}
        </div>
      ))}
    </div>
  );
}

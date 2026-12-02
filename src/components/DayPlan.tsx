"use client";
import { useEffect, useState } from "react";

export type Block = { min: number; title: string; detail: string; club?: string };
export type Day = { key: string; name: string; theme: string; gym: Block[]; sim: Block[] };

const KEYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const clock = (start: number, mins: number) => {
  const h = Math.floor(start / 60), m = start % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}`;
};

function Group({ title, start, blocks, colors }: { title: string; start: number; blocks: Block[]; colors: Record<string, string> }) {
  let t = start;
  const total = blocks.reduce((a, b) => a + b.min, 0);
  return (
    <div style={{ marginTop: 18 }}>
      <div className="panel-head" style={{ marginBottom: 8 }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{title}</h3>
        <p className="sub" style={{ margin: 0 }}>{total} min</p>
      </div>
      <div className="timeline" role="list">
        {blocks.map((b, i) => (
          <div key={i} role="listitem" style={{ flex: b.min, borderTopColor: (b.club && colors[b.club]) || "var(--line-2)" }} title={b.detail}>
            <b>{b.title}</b><span>{b.min} min</span>
          </div>
        ))}
      </div>
      <ul className="notes" style={{ marginTop: 14 }}>
        {blocks.map((b, i) => {
          const at = t; t += b.min;
          return <li key={i}><div><b style={{ fontWeight: 600 }}>{clock(at, b.min)}, {b.title} ({b.min} min).</b> <span>{b.detail}</span></div></li>;
        })}
      </ul>
    </div>
  );
}

export default function DayPlan({ days, colors }: { days: Day[]; colors: Record<string, string> }) {
  const [sel, setSel] = useState("Mon");
  useEffect(() => {
    // After the sim session ends (9:30), show tomorrow; otherwise today.
    const now = new Date();
    const after = now.getHours() * 60 + now.getMinutes() >= 9 * 60 + 30;
    setSel(KEYS[(now.getDay() + (after ? 1 : 0)) % 7]);
  }, []);
  const day = days.find((d) => d.key === sel) ?? days[0];
  return (
    <div>
      <div className="seg" role="group" aria-label="Day of the week" style={{ flexWrap: "wrap" }}>
        {days.map((d) => (
          <button key={d.key} aria-pressed={sel === d.key} onClick={() => setSel(d.key)}>{d.key}</button>
        ))}
      </div>
      <h2 style={{ marginTop: 16, marginBottom: 2 }}>{day.name}: {day.theme}</h2>
      {day.gym.length > 0 ? <Group title="Gym, 6:00 to 7:00" start={6 * 60} blocks={day.gym} colors={{}} /> : <p className="sub" style={{ marginTop: 14 }}>No gym today.</p>}
      <p className="sub" style={{ marginTop: 14 }}>Shot counts assume about 2.5 shots a minute.</p>
      <Group title="Simulator, 7:30 to 9:00" start={7 * 60 + 30} blocks={day.sim} colors={colors} />
    </div>
  );
}

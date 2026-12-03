"use client";
import { useEffect, useState } from "react";
import { useLog } from "@/lib/useLog";
import { addDays, dow, gymIndex, iso, parse, simIndex } from "@/lib/planlogic";

export type Block = { min: number; title: string; detail: string; club?: string };
export type Day = { key: string; name: string; theme: string; gym: Block[]; sim: Block[] };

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

const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function DayPlan({ days, colors }: { days: Day[]; colors: Record<string, string> }) {
  const { log, ready } = useLog();
  const [today, setToday] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    // After the sim session ends (9:30), open tomorrow; otherwise today.
    const now = new Date();
    const t = iso(now);
    const after = now.getHours() * 60 + now.getMinutes() >= 9 * 60 + 30;
    setToday(t);
    setSel(after ? addDays(t, 1) : t);
  }, []);
  if (!today || !sel || !ready) return <p className="sub">Loading your plan…</p>;

  const dates = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const w = dow(sel);
  const gi = gymIndex(log, sel);
  const si = simIndex(log, sel);
  const sim = days[si];
  const gym = gi === null ? [] : days[gi].gym;
  const label = (d: string, i: number) => (i === 0 ? "Today" : i === 1 ? "Tomorrow" : `${SHORT[dow(d)]} ${parse(d).getDate()}`);
  const moved: string[] = [];
  if (gi !== null && gi !== w) moved.push(`gym is ${days[gi].name}'s`);
  if (si !== w) moved.push(`sim is ${days[si].name}'s`);

  return (
    <div>
      <div className="seg" role="group" aria-label="Day" style={{ flexWrap: "wrap" }}>
        {dates.map((d, i) => (
          <button key={d} aria-pressed={sel === d} onClick={() => setSel(d)}>{label(d, i)}</button>
        ))}
      </div>
      <h2 style={{ marginTop: 16, marginBottom: 2 }}>{days[w].name}: {sim.theme}</h2>
      {moved.length > 0 && <p className="sub" style={{ margin: "2px 0 0" }}>Moved because of a skipped day: {moved.join(", ")} plan.</p>}
      {gym.length > 0 ? <Group title="Gym, 6:00 to 7:00" start={6 * 60} blocks={gym} colors={{}} /> : <p className="sub" style={{ marginTop: 14 }}>No gym today.</p>}
      <p className="sub" style={{ marginTop: 14 }}>Shot counts assume about 2.5 shots a minute.</p>
      <Group title="Simulator, 7:30 to 9:00" start={7 * 60 + 30} blocks={sim.sim} colors={colors} />
    </div>
  );
}

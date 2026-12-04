"use client";
import { useEffect, useState } from "react";
import { useLog } from "@/lib/useLog";
import { useEdits } from "@/lib/useEdits";
import { addDays, dow, gymIndex, iso, parse, simIndex } from "@/lib/planlogic";

export type Block = { min: number; title: string; detail: string; club?: string };
export type Day = { key: string; name: string; theme: string; gym: Block[]; sim: Block[] };

const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const clock = (start: number) => {
  const h = Math.floor(start / 60), m = start % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}`;
};
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const fromTime = (s: string) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const small: React.CSSProperties = { minHeight: 36, minWidth: 36, padding: "0 10px", borderRadius: 8, border: "1px solid var(--line-2)", background: "var(--panel-2)", color: "var(--text)", font: "inherit", cursor: "pointer" };
const field: React.CSSProperties = { font: "inherit", color: "var(--text)", background: "var(--bg)", border: "1px solid var(--line-2)", borderRadius: 8, padding: "8px 10px", width: "100%", boxSizing: "border-box" };

function Group({ title, start, blocks, colors, editing, onStart, onChange }: {
  title: string; start: number; blocks: Block[]; colors: Record<string, string>;
  editing: boolean; onStart: (m: number) => void; onChange: (b: Block[]) => void;
}) {
  let t = start;
  const total = blocks.reduce((a, b) => a + b.min, 0);
  const set = (i: number, p: Partial<Block>) => onChange(blocks.map((b, k) => (k === i ? { ...b, ...p } : b)));
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= blocks.length) return;
    const n = [...blocks]; [n[i], n[j]] = [n[j], n[i]]; onChange(n);
  };
  return (
    <div style={{ marginTop: 18 }}>
      <div className="panel-head" style={{ marginBottom: 8 }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{title}</h3>
        {editing ? (
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: "var(--muted)" }}>
            Start <input type="time" value={toTime(start)} onChange={(e) => e.target.value && onStart(fromTime(e.target.value))} style={{ ...field, width: "auto" }} />
          </label>
        ) : (
          <p className="sub" style={{ margin: 0 }}>{clock(start)} to {clock(start + total)} · {total} min</p>
        )}
      </div>
      {!editing && (
        <div className="timeline" role="list">
          {blocks.map((b, i) => (
            <div key={i} role="listitem" style={{ flex: b.min, borderTopColor: (b.club && colors[b.club]) || "var(--line-2)" }} title={b.detail}>
              <b>{b.title}</b><span>{b.min} min</span>
            </div>
          ))}
        </div>
      )}
      {editing ? (
        <div style={{ display: "grid", gap: 10 }}>
          {blocks.map((b, i) => {
            const at = t; t += b.min;
            return (
              <div key={i} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: 10, display: "grid", gap: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "var(--muted)" }}>
                  <span>{clock(at)}</span>
                  <span style={{ display: "flex", gap: 6 }}>
                    <button style={small} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                    <button style={small} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                    <button style={small} onClick={() => onChange(blocks.filter((_, k) => k !== i))} aria-label="Delete block">Delete</button>
                  </span>
                </div>
                <input style={field} value={b.title} onChange={(e) => set(i, { title: e.target.value })} aria-label="Block title" />
                <textarea style={{ ...field, minHeight: 64, resize: "vertical" }} value={b.detail} onChange={(e) => set(i, { detail: e.target.value })} aria-label="Block details" />
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button style={small} onClick={() => set(i, { min: Math.max(5, b.min - 5) })} aria-label="5 minutes less">−5</button>
                  <b style={{ minWidth: 64, textAlign: "center" }}>{b.min} min</b>
                  <button style={small} onClick={() => set(i, { min: b.min + 5 })} aria-label="5 minutes more">+5</button>
                </div>
              </div>
            );
          })}
          <button style={{ ...small, justifySelf: "start" }} onClick={() => onChange([...blocks, { min: 10, title: "New block", detail: "" }])}>Add a block</button>
        </div>
      ) : (
        <ul className="notes" style={{ marginTop: 14 }}>
          {blocks.map((b, i) => {
            const at = t; t += b.min;
            return <li key={i}><div><b style={{ fontWeight: 600 }}>{clock(at)}, {b.title} ({b.min} min).</b> <span>{b.detail}</span></div></li>;
          })}
        </ul>
      )}
    </div>
  );
}

export default function DayPlan({ days, colors }: { days: Day[]; colors: Record<string, string> }) {
  const { log, ready } = useLog();
  const { edits, patch, reset } = useEdits();
  const [today, setToday] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    // After the sim session ends (9:30), open tomorrow; otherwise today.
    const now = new Date();
    const t = iso(now);
    const after = now.getHours() * 60 + now.getMinutes() >= 9 * 60 + 30;
    setToday(t);
    setSel(after ? addDays(t, 1) : t);
  }, []);
  // Tapping a day in the check-in calendar jumps the plan to that day.
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<string>).detail;
      if (!d) return;
      setSel(d); setEditing(false);
      requestAnimationFrame(() => document.getElementById("day-plan")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    };
    window.addEventListener("tm-select-day", on);
    return () => window.removeEventListener("tm-select-day", on);
  }, []);
  if (!today || !sel || !ready) return <p className="sub">Loading your plan…</p>;

  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const dates = week.includes(sel) ? week : sel < today ? [sel, ...week] : [...week, sel].sort();
  const w = dow(sel);
  const gi = gymIndex(log, sel);
  const si = simIndex(log, sel);
  const ed = edits[sel] ?? {};
  const baseGym = gi === null ? [] : days[gi].gym;
  const gym = ed.gym ?? baseGym;
  const sim = ed.sim ?? days[si].sim;
  const gymStart = ed.gymStart ?? 6 * 60;
  const simStart = ed.simStart ?? 7 * 60 + 30;
  const label = (d: string) => (d === today ? "Today" : d === addDays(today, 1) ? "Tomorrow" : `${SHORT[dow(d)]} ${parse(d).getDate()}`);
  const moved: string[] = [];
  if (gi !== null && gi !== w) moved.push(`gym is ${days[gi].name}'s`);
  if (si !== w) moved.push(`sim is ${days[si].name}'s`);
  const changed = Object.keys(ed).length > 0;

  // Workouts the user can drop into any day.
  const gymOptions = [
    ...days.slice(0, 5).filter((d, i, a) => a.findIndex((x) => x.gym[1]?.title === d.gym[1]?.title) === i).map((d) => ({ name: d.gym[1].title.replace("Lift: ", ""), blocks: d.gym })),
    { name: "treadmill and mobility only", blocks: [
      { min: 10, title: "Water row and mobility", detail: "5 min easy on the water rower, then 5 min of mobility." },
      { min: 15, title: "Treadmill", detail: "Uphill walk at 3.2 mph and 10.5° incline." },
      { min: 15, title: "Mobility", detail: "Hips, thoracic spine, shoulders." },
    ] },
  ];

  return (
    <div id="day-plan" style={{ scrollMarginTop: 72 }}>
      <div className="seg" role="group" aria-label="Day" style={{ flexWrap: "wrap" }}>
        {dates.map((d) => (
          <button key={d} aria-pressed={sel === d} onClick={() => { setSel(d); setEditing(false); }}>{label(d)}</button>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 16 }}>
        <h2 style={{ margin: 0 }}>{days[w].name}: {days[si].theme}</h2>
        <button style={small} onClick={() => setEditing(!editing)} aria-pressed={editing}>{editing ? "Done" : "Edit"}</button>
      </div>
      {moved.length > 0 && <p className="sub" style={{ margin: "2px 0 0" }}>Moved because of a skipped day: {moved.join(", ")} plan.</p>}
      {changed && <p className="sub" style={{ margin: "2px 0 0" }}>You changed this day. <button style={{ ...small, minHeight: 28, padding: "0 8px" }} onClick={() => reset(sel)}>Reset to plan</button></p>}

      {/* Sessions list in clock order: whichever starts first goes on top. */}
      <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ order: gym.length > 0 && (sim.length === 0 || gymStart <= simStart) ? 0 : 1 }}>
      {gym.length > 0 ? (
        <>
          <Group title="Gym" start={gymStart} blocks={gym} colors={{}} editing={editing}
            onStart={(m) => patch(sel, { gymStart: m })} onChange={(b) => patch(sel, { gym: b })} />
          {editing && <button style={{ ...small, marginTop: 10 }} onClick={() => patch(sel, { gym: [] })}>Remove gym from this day</button>}
        </>
      ) : (
        <div style={{ marginTop: 14 }}>
          <p className="sub" style={{ margin: 0 }}>No gym today.</p>
          {editing && (
            <label style={{ display: "grid", gap: 6, marginTop: 8, fontSize: 13, color: "var(--muted)" }}>
              Add a gym session
              <select style={field} value="" onChange={(e) => { const o = gymOptions[Number(e.target.value)]; if (o) patch(sel, { gym: o.blocks.map((b) => ({ ...b })) }); }}>
                <option value="">Choose a workout…</option>
                {gymOptions.map((o, i) => <option key={i} value={i}>{o.name}</option>)}
              </select>
            </label>
          )}
        </div>
      )}

      </div>
      <div style={{ order: gym.length > 0 && (sim.length === 0 || gymStart <= simStart) ? 1 : 0 }}>
      <p className="sub" style={{ marginTop: 14 }}>Shot counts assume about 2.5 shots a minute.</p>
      {sim.length > 0 ? (
        <>
          <Group title="Simulator" start={simStart} blocks={sim} colors={colors} editing={editing}
            onStart={(m) => patch(sel, { simStart: m })} onChange={(b) => patch(sel, { sim: b })} />
          {editing && <button style={{ ...small, marginTop: 10 }} onClick={() => patch(sel, { sim: [] })}>Remove sim from this day</button>}
        </>
      ) : (
        <div style={{ marginTop: 6 }}>
          <p className="sub" style={{ margin: 0 }}>No simulator today.</p>
          {editing && <button style={{ ...small, marginTop: 8 }} onClick={() => patch(sel, { sim: days[si].sim.map((b) => ({ ...b })) })}>Add the sim session back</button>}
        </div>
      )}
      </div>
      </div>
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";
import { useLog } from "@/lib/useLog";
import { FIRST_DAY, addDays, dow, iso, parse, status } from "@/lib/planlogic";

const LABEL = { both: "Gym and sim", gym: "Gym only", sim: "Sim only", none: "Neither" } as const;
const longDay = (s: string) => parse(s).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

export default function CheckIn() {
  const { log, ready, setSkip } = useLog();
  const [today, setToday] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null); // first of month
  useEffect(() => { const t = iso(new Date()); setToday(t); setSel(t); setMonth(t.slice(0, 8) + "01"); }, []);
  if (!today || !sel || !month || !ready) return null;

  const first = parse(month);
  const lead = dow(month);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => addDays(month, i))];
  const tracked = (d: string) => d >= FIRST_DAY && d <= today;
  const s = log[sel] ?? {};
  const shiftMonth = (n: number) => { const d = new Date(first.getFullYear(), first.getMonth() + n, 1); setMonth(iso(d)); };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Check in</h2>
        <p className="sub">{longDay(sel)}{sel === today ? " (today)" : ""}</p>
      </div>
      <div style={{ display: "grid", gap: 10 }}>
        <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 40 }}>
          <input type="checkbox" checked={!!s.gym} onChange={(e) => setSkip(sel, "gym", e.target.checked)} style={{ width: 20, height: 20 }} />
          <span>Skipped the gym</span>
        </label>
        <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 40 }}>
          <input type="checkbox" checked={!!s.sim} onChange={(e) => setSkip(sel, "sim", e.target.checked)} style={{ width: 20, height: 20 }} />
          <span>Skipped the simulator</span>
        </label>
      </div>
      <p className="sub" style={{ fontSize: 12.5, margin: "8px 0 14px" }}>
        Check a box and that day&apos;s workout moves to the next day. Days stay as done unless you mark them. Saved on this device.
      </p>

      <div className="panel-head" style={{ marginBottom: 8 }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{first.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3>
        <div style={{ display: "flex", gap: 6 }}>
          <button className="chip" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
          <button className="chip" onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, textAlign: "center", fontSize: 12, color: "var(--muted)" }}>
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const on = tracked(d);
          const st = on ? status(log, d) : null;
          const sk = log[d] ?? {};
          return (
            <button
              key={d}
              onClick={() => setSel(d)}
              aria-label={`${longDay(d)}${st ? `: ${LABEL[st]}` : ""}`}
              aria-pressed={sel === d}
              style={{
                border: sel === d ? "1.5px solid var(--chalk)" : "1px solid var(--line)",
                background: d === today ? "var(--panel-2)" : "transparent",
                color: on ? "var(--text)" : "var(--faint)",
                borderRadius: 8, padding: "6px 0 5px", minHeight: 48, font: "inherit", fontSize: 13, cursor: "pointer",
              }}
            >
              <div>{parse(d).getDate()}</div>
              {on ? (
                <div style={{ display: "flex", justifyContent: "center", gap: 4, marginTop: 4 }}>
                  <i title="Gym" style={{ width: 8, height: 8, borderRadius: "50%", border: "1.5px solid var(--chalk)", background: sk.gym ? "transparent" : "var(--chalk)" }} />
                  <i title="Sim" style={{ width: 8, height: 8, borderRadius: "50%", border: "1.5px solid var(--good)", background: sk.sim ? "transparent" : "var(--good)" }} />
                </div>
              ) : <div style={{ height: 12 }} />}
            </button>
          );
        })}
      </div>
      <p className="sub" style={{ fontSize: 12.5, margin: "10px 0 0" }}>
        Left dot is the gym (orange), right dot is the simulator (green). Filled means you went, hollow means skipped.
      </p>
      {tracked(sel) && <p style={{ margin: "6px 0 0", fontWeight: 600 }}>{longDay(sel)}: {LABEL[status(log, sel)]}</p>}
    </section>
  );
}

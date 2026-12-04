"use client";
import { useState } from "react";
import { FIRST_DAY, addDays, dow, iso, parse, status, type Log } from "@/lib/planlogic";

const LABEL = { both: "Gym and sim", gym: "Gym only", sim: "Sim only", none: "Neither" } as const;
const longDay = (s: string) => parse(s).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

export default function Calendar({ log, today, sel, onSelect }: { log: Log; today: string; sel?: string; onSelect?: (d: string) => void }) {
  const [month, setMonth] = useState(today.slice(0, 8) + "01");
  const first = parse(month);
  const lead = dow(month);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => addDays(month, i))];
  const tracked = (d: string) => d >= FIRST_DAY && d <= today;
  const shift = (n: number) => setMonth(iso(new Date(first.getFullYear(), first.getMonth() + n, 1)));
  return (
    <div>
      <div className="panel-head" style={{ marginBottom: 8 }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{first.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3>
        <div style={{ display: "flex", gap: 6 }}>
          <button className="chip" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
          <button className="chip" onClick={() => shift(1)} aria-label="Next month">›</button>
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
              onClick={() => onSelect?.(d)}
              disabled={!onSelect}
              aria-label={`${longDay(d)}${st ? `: ${LABEL[st]}` : ""}`}
              aria-pressed={sel === d}
              style={{
                border: sel === d ? "1.5px solid var(--chalk)" : "1px solid var(--line)",
                background: d === today ? "var(--panel-2)" : "transparent",
                color: on ? "var(--text)" : "var(--faint)",
                borderRadius: 8, padding: "6px 0 5px", minHeight: 48, font: "inherit", fontSize: 13, cursor: onSelect ? "pointer" : "default",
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
        Left dot is the gym (orange), right dot is the simulator (green). Filled means done, hollow means skipped.
      </p>
    </div>
  );
}

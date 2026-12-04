"use client";
import { useEffect, useState } from "react";
import { useLog } from "@/lib/useLog";
import Calendar from "@/components/Calendar";
import { FIRST_DAY, iso, parse, status } from "@/lib/planlogic";

const LABEL = { both: "Gym and sim", gym: "Gym only", sim: "Sim only", none: "Neither" } as const;
const longDay = (s: string) => parse(s).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

export default function CheckIn() {
  const { log, ready, setSkip } = useLog();
  const [today, setToday] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { const t = iso(new Date()); setToday(t); setSel(t); }, []);
  if (!today || !sel || !ready) return null;

  const tracked = (d: string) => d >= FIRST_DAY && d <= today;
  const s = log[sel] ?? {};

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

      <Calendar log={log} today={today} sel={sel} onSelect={(d) => { setSel(d); window.dispatchEvent(new CustomEvent("tm-select-day", { detail: d })); }} />
      {tracked(sel) && <p style={{ margin: "6px 0 0", fontWeight: 600 }}>{longDay(sel)}: {LABEL[status(log, sel)]}</p>}
    </section>
  );
}

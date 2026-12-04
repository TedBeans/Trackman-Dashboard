"use client";
import { useEffect, useState } from "react";
import Calendar from "@/components/Calendar";
import { supabase } from "@/lib/supabase";
import { FIRST_DAY, iso, status, type Log } from "@/lib/planlogic";

type Shared = { name: string | null; log: { date: string; gym: boolean; sim: boolean }[] } | null;

export default function SharePage() {
  const [state, setState] = useState<"loading" | "missing" | "ok">("loading");
  const [data, setData] = useState<Shared>(null);
  const today = iso(new Date());
  useEffect(() => {
    const t = new URLSearchParams(location.search).get("t");
    if (!supabase || !t) { setState("missing"); return; }
    supabase.rpc("shared_progress", { t }).then(({ data: d, error }) => {
      if (error || !d) setState("missing"); else { setData(d as Shared); setState("ok"); }
    });
  }, []);
  if (state === "loading") return <p className="sub">Loading…</p>;
  if (state === "missing" || !data) return (
    <div className="stack"><header className="page-head"><h1>Link not available</h1><p className="sub">This link is off or wrong. Ask for a new one.</p></header></div>
  );
  const log: Log = {};
  for (const r of data.log) if (r.gym || r.sim) log[r.date] = { ...(r.gym ? { gym: true } : {}), ...(r.sim ? { sim: true } : {}) };
  let both = 0, gym = 0, sim = 0, days = 0;
  for (let d = FIRST_DAY; d <= today; d = new Date(new Date(d + "T12:00:00").getTime() + 864e5).toISOString().slice(0, 10)) {
    days++; const s = status(log, d);
    if (s === "both") both++; if (s !== "sim" && s !== "none") gym++; if (s !== "gym" && s !== "none") sim++;
  }
  return (
    <div className="stack">
      <header className="page-head" style={{ marginBottom: 20 }}>
        <h1>{data.name ? `${data.name}'s training` : "Training"}</h1>
        <p className="sub">Gym and simulator check-ins since Dec 1.</p>
      </header>
      <section className="panel">
        <div className="tiles" style={{ marginBottom: 14 }}>
          <div className="tile"><div className="v">{gym}<small>of {days}</small></div><div className="l">Gym days</div></div>
          <div className="tile"><div className="v">{sim}<small>of {days}</small></div><div className="l">Sim days</div></div>
        </div>
        <Calendar log={log} today={today} />
      </section>
    </div>
  );
}

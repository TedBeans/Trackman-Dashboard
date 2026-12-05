import Link from "next/link";
import BagLadder from "@/components/BagLadder";
import BagAnalysis from "@/components/BagAnalysis";
import { drillPlan } from "@/lib/drills";
import { getData } from "@/lib/data";
import { METRICS, goalProgress, latestDate, type MetricKey } from "@/lib/stats";
import { fmt, longDate } from "@/lib/format";
import DayPlan from "@/components/DayPlan";
import CheckIn from "@/components/CheckIn";
import AccountBar from "@/components/AccountBar";
import week from "../../data/week.json";
import { bagRows } from "@/lib/views";

export default function Today() {
  const { clubs } = getData();
  const date = latestDate();
  const goals = goalProgress();
  const colors = Object.fromEntries(clubs.map((c) => [c.id, c.color]));
  const colorOf = (id?: string) => clubs.find((c) => c.id === id)?.color ?? "var(--line-2)";
  const labelOf = (id: string) => clubs.find((c) => c.id === id)?.label ?? id;

  return (
    <div className="stack">
      <header className="page-head" style={{ marginBottom: 20 }}>
        <h1>Your training day</h1>
        <p className="sub">Gym from 6, simulator from 7:30. Last session logged: {longDate(date)}.</p>
      </header>

      <AccountBar />
      <CheckIn />

      <div className="split wide">
        <section className="panel">
          <DayPlan days={week.days} colors={colors} />
          <p style={{ marginTop: 16 }}><Link href="/drills" className="measure" style={{ textDecoration: "underline" }}>See every drill and the full week</Link></p>
        </section>
        <section className="panel">
          <div className="panel-head" style={{ marginBottom: 6 }}><h2>Goals</h2></div>
          {goals.map(({ goal, current, first, met, pct }) => {
            const m = METRICS[goal.metric as MetricKey];
            const u = m.unit === "%" ? "%" : m.unit ? ` ${m.unit}` : "";
            return (
              <div key={goal.id} style={{ padding: "10px 0", display: "grid", gap: 6 }}>
                <b style={{ fontWeight: 600, fontSize: 13.5 }}>{goal.title ?? `${labelOf(goal.club)} ${m.label.toLowerCase()}`}</b>
                <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Number.isNaN(pct) ? 0 : Math.round(pct * 100)} aria-label={met ? "Goal met" : "Progress toward goal"}><i style={{ width: `${Number.isNaN(pct) ? 0 : Math.max(pct * 100, 2)}%` }} /></div>
                <div className="goal-nums">
                  <span><small>Start</small>{fmt(first, m.digits)}{u}</span>
                  <span className="now"><small>Now</small>{fmt(current, m.digits)}{u}</span>
                  <span><small>Goal</small>{fmt(goal.target, m.digits)}{u}</span>
                </div>
              </div>
            );
          })}
          <p className="sub" style={{ fontSize: 12.5, marginTop: 6 }}>Starting goals built from your answers. Tell me when to raise them.</p>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Your bag, by distance</h2>
          <p className="sub">Longest club on top. Every session combined. Averages use only your good shots: carry, spin and roll-out all close to that club's norm. Faded dots were left out. <Link href={`/session/${date}`} style={{ textDecoration: "underline" }}>Open the full session</Link></p>
        </div>
        <BagLadder rows={bagRows()} />
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Bag analysis</h2>
          <p className="sub">Every shot logged, and how many were good shots: carry, spin and roll-out all close to that club's norm for the day. Lowest good-shot rate first, so the top of this list is where practice pays off most.</p>
        </div>
        <BagAnalysis rows={bagRows()} />
      </section>
    </div>
  );
}

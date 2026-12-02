import DayPlan from "@/components/DayPlan";
import week from "../../../data/week.json";
import { drillPlan } from "@/lib/drills";
import { getData } from "@/lib/data";
import { METRICS, goalProgress, type MetricKey } from "@/lib/stats";
import { fmt, longDate } from "@/lib/format";

export default function DrillsPage() {
  const { clubs } = getData();
  const { date, drills } = drillPlan();
  const goals = goalProgress();
  const colorOf = (id?: string) => clubs.find((c) => c.id === id)?.color ?? "var(--line-2)";
  const labelOf = (id: string) => clubs.find((c) => c.id === id)?.label ?? id;
  const colors = Object.fromEntries(clubs.map((c) => [c.id, c.color]));

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Drills and goals</h1>
        <p className="sub">The weekly schedule is below. The drill ideas further down are picked from your {longDate(date)} numbers.</p>
      </header>

      <section className="panel">
        <div className="panel-head"><h2>Your week</h2></div>
        <DayPlan days={week.days} colors={colors} />
      </section>

      <div className="grid-2">
        {drills.map((d, i) => (
          <section className="panel drill" key={i}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="dot" style={{ background: colorOf(d.club) }} />
              <h2>{d.title}</h2>
            </div>
            <p className="sub">{d.why}</p>
            <ol>{d.steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
            <p className="measure">{d.measure}</p>
          </section>
        ))}
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Goals</h2>
          <p className="sub">Edit <code>data/goals.json</code> to change these. Progress is measured from your first logged value.</p>
        </div>
        {goals.map(({ goal, current, met, pct }) => {
          const m = METRICS[goal.metric as MetricKey];
          return (
            <div className="goal" key={goal.id}>
              <div>
                <h3>{goal.title ?? `${labelOf(goal.club)}: ${m.label}`}</h3><p className="meta">Goal: {goal.direction === "up" ? "reach" : "get down to"} {fmt(goal.target, m.digits)}{m.unit === "%" ? "%" : m.unit ? ` ${m.unit}` : ""}</p>
                
              </div>
              <div>
                <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Number.isNaN(pct) ? 0 : Math.round(pct * 100)} aria-label="Progress toward goal"><i style={{ width: `${Number.isNaN(pct) ? 0 : pct * 100}%` }} /></div>
              </div>
              <div className="val">{fmt(current, m.digits)}{m.unit === "%" ? "%" : ""} <small>{met ? "goal met" : "now"}</small></div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

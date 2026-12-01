import { drillPlan } from "@/lib/drills";
import { getData } from "@/lib/data";
import { METRICS, goalProgress, type MetricKey } from "@/lib/stats";
import { fmt, longDate } from "@/lib/format";

export default function DrillsPage() {
  const { clubs } = getData();
  const { date, plan, drills } = drillPlan();
  const goals = goalProgress();
  const colorOf = (id?: string) => clubs.find((c) => c.id === id)?.color ?? "var(--line-2)";
  const labelOf = (id: string) => clubs.find((c) => c.id === id)?.label ?? id;
  const total = plan.reduce((a, b) => a + b.minutes, 0);

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Drills and goals</h1>
        <p className="sub">Built from your {longDate(date)} numbers. The plan favors the clubs that missed the target most, and rebuilds every time new data is added.</p>
      </header>

      <section className="panel">
        <div className="panel-head">
          <h2>Tomorrow&apos;s {total} minutes</h2>
          <p className="sub">Block widths match the time.</p>
        </div>
        <div className="timeline" role="list">
          {plan.map((b, i) => (
            <div key={i} role="listitem" style={{ flex: b.minutes, borderTopColor: colorOf(b.club) }} title={b.detail}>
              <b>{b.title}</b>
              <span>{b.minutes} min</span>
            </div>
          ))}
        </div>
        <ul className="notes" style={{ marginTop: 18 }}>
          {plan.map((b, i) => (
            <li key={i}><div><b style={{ fontWeight: 600 }}>{b.minutes} min, {b.title}.</b> <span>{b.detail}</span></div></li>
          ))}
        </ul>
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
                <h3>{labelOf(goal.club)}: {m.label.toLowerCase().replace("(sd)", "(SD)")} {goal.direction === "up" ? "at least" : "at most"} {fmt(goal.target, m.digits)}{m.unit === "%" ? "%" : m.unit ? ` ${m.unit}` : ""}</h3>
                {goal.note && <p className="meta">{goal.note}</p>}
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

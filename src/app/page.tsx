import Link from "next/link";
import BagLadder from "@/components/BagLadder";
import { drillPlan } from "@/lib/drills";
import { getData } from "@/lib/data";
import { METRICS, goalProgress, latestDate, type MetricKey } from "@/lib/stats";
import { fmt, longDate } from "@/lib/format";
import { ladderRows } from "@/lib/views";

export default function Today() {
  const { clubs } = getData();
  const date = latestDate();
  const { plan } = drillPlan();
  const goals = goalProgress();
  const total = plan.reduce((a, b) => a + b.minutes, 0);
  const colorOf = (id?: string) => clubs.find((c) => c.id === id)?.color ?? "var(--line-2)";
  const labelOf = (id: string) => clubs.find((c) => c.id === id)?.label ?? id;

  return (
    <div className="stack">
      <header className="page-head" style={{ marginBottom: 20 }}>
        <h1>Tomorrow&apos;s {total} minutes</h1>
        <p className="sub">Built from your {longDate(date)} session. The plan leans on the clubs that missed the target most, and rebuilds whenever new data is added.</p>
      </header>

      <div className="split" style={{ gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)" }}>
        <section className="panel">
          <div className="timeline" role="list">
            {plan.map((b, i) => (
              <div key={i} role="listitem" style={{ flex: b.minutes, borderTopColor: colorOf(b.club) }} title={b.detail}>
                <b>{b.title}</b><span>{b.minutes} min</span>
              </div>
            ))}
          </div>
          <ul className="notes" style={{ marginTop: 18 }}>
            {plan.map((b, i) => <li key={i}><div><b style={{ fontWeight: 600 }}>{b.minutes} min, {b.title}.</b> <span>{b.detail}</span></div></li>)}
          </ul>
          <p style={{ marginTop: 16 }}><Link href="/drills" className="measure" style={{ textDecoration: "underline" }}>See every drill</Link></p>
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
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--muted)" }}>
                  <span>Start {fmt(first, m.digits)}{u}</span>
                  <span style={{ color: "var(--text)" }}>Now {fmt(current, m.digits)}{u}</span>
                  <span>Goal {fmt(goal.target, m.digits)}{u}</span>
                </div>
              </div>
            );
          })}
          <p className="sub" style={{ fontSize: 12.5, marginTop: 6 }}>These are placeholders. Tell me your real goals and I will replace them.</p>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Your bag, by distance</h2>
          <p className="sub">Longest club on top. Hover a row for the numbers. <Link href={`/session/${date}`} style={{ textDecoration: "underline" }}>Open the full session</Link></p>
        </div>
        <BagLadder rows={ladderRows(date)} />
      </section>
    </div>
  );
}

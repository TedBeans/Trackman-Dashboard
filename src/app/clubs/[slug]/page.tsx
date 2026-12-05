import ClubTabs from "@/components/ClubTabs";
import { drillPlan } from "@/lib/drills";
import { METRICS, goalProgress, type MetricKey } from "@/lib/stats";
import { notFound } from "next/navigation";
import ShotBars from "@/components/ShotBars";
import TrendPanel from "@/components/TrendPanel";
import { getData, mapShots } from "@/lib/data";
import DispersionMap from "@/components/DispersionMap";
import { clubStats, latestDate, previousDate } from "@/lib/stats";
import { buildMetrics } from "@/lib/trend";
import { fmt, longDate, signed } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() {
  return getData().clubs.map((c) => ({ slug: c.slug }));
}

export default async function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { clubs, shots, dates } = getData();
  const meta = clubs.find((c) => c.slug === slug);
  if (!meta) notFound();

  const clubDates = dates.filter((d) => shots.some((s) => s.date === d && s.club === meta.id));
  if (!clubDates.length) {
    const sm = getData().summaries.filter((x) => x.club === meta.id).slice(-1)[0];
    return (
      <div className="panel">
        <h2>{meta.label}</h2>
        <p>No per-shot data yet for this club.{sm ? ` Latest summary (${longDate(sm.date)}): ${sm.target ?? "—"} yd target, ${sm.hitPct ?? "—"}% hit, ${sm.fromTarget ?? "—"} yds from target.` : ""}</p>
      </div>
    );
  }
  const date = clubDates.includes(latestDate()) ? latestDate() : clubDates[clubDates.length - 1];
  const s = clubStats(date, meta.id)!;
  const prevD = previousDate(date, meta.id);
  const prev = prevD ? clubStats(prevD, meta.id) : null;
  const rows = shots.filter((x) => x.date === date && x.club === meta.id).sort((a, b) => a.shot - b.shot);
  const metrics = buildMetrics([meta.id], ["carry", "total", "carry_sd", "hit_pct", "from_target", "spin", "launch", "smash", "ball_speed", "club_speed"], true);
  const diff = (a: number | null, b: number | null | undefined, d = 1) => (prev && a !== null && b !== null && b !== undefined ? <small>{signed(a - b, d)}</small> : null);

  const club = drillPlan().drills.filter((d) => d.club === meta.id);
  const goals = goalProgress().filter((g) => g.goal.club === meta.id);
  const mini = mapShots(date, meta.id);
  const hasSides = mini.some((m) => m.sideCarry !== null);

  const tile = (v: string, unit: string, label: string, d: React.ReactNode) => (
    <div className="tile"><div className="v">{v}<small>{unit} {d}</small></div><div className="l">{label}</div></div>
  );

  const overview = (
    <>
      <div className="tiles">
        {tile(fmt(s.carry), "yds", "Average carry", diff(s.carry, prev?.carry))}
        {tile(s.hitPct === null ? "—" : String(s.hitPct), "%", `Hit${s.target ? ` (${s.target}-yd target)` : ""}`, diff(s.hitPct, prev?.hitPct, 0))}
        {tile(fmt(s.fromTarget), "yds", "From target", diff(s.fromTarget, prev?.fromTarget))}
        {tile(fmt(s.carrySd), "yds", "Carry spread (SD)", diff(s.carrySd, prev?.carrySd))}
      </div>
      <div className="grid-2">
        <section className="panel">
          <h2 style={{ marginBottom: 12, fontSize: 15 }}>Carry, shot by shot</h2>
          <div className="half"><ShotBars carries={rows.map((r) => r.carry)} color={meta.color} median={s.carryMedian} /></div>
          <p className="sub" style={{ marginTop: 10, fontSize: 13 }}>Red bars carried under 80% of the median.</p>
        </section>
        <section className="panel">
          <h2 style={{ marginBottom: 12, fontSize: 15 }}>Dispersion</h2>
          {hasSides ? <div className="half"><DispersionMap shots={mini} color={meta.color} label={meta.label} target={s.target} compact /></div> : <div className="empty">No side-to-side data yet.</div>}
        </section>
      </div>
      <section className="panel callout">
        <b>Next drill</b>
        <div>{club[0] ? <><b style={{ fontWeight: 600 }}>{club[0].title}.</b> <span className="sub">{club[0].measure}</span></> : <span className="sub">No drill picked for this club yet. It was not one of the clubs that missed the most.</span>}</div>
      </section>
    </>
  );

  const shotsPanel = (
    <>
      {[...clubDates].reverse().map((d) => {
        const dayRows = shots.filter((x) => x.date === d && x.club === meta.id).sort((a, b) => a.shot - b.shot);
        const ds = clubStats(d, meta.id)!;
        return (
          <section className="panel" key={d}>
            <div className="panel-head">
              <h2>{longDate(d)}</h2>
              <p className="sub">{dayRows.length} shots · median carry {fmt(ds.carryMedian)}</p>
            </div>
            <div className="table-wrap">
              <table className="shots">
                <thead>
                  <tr><th>Shot</th><th>Club mph</th><th>Attack°</th><th>Ball mph</th><th>Launch°</th><th>Spin rpm</th><th>Carry</th><th>Total</th><th>Apex ft</th></tr>
                </thead>
                <tbody>
                  {dayRows.map((r) => {
                    const miss = r.carry < ds.carryMedian * 0.8;
                    return (
                      <tr key={r.shot}>
                        <td className="num-muted">{r.shot}</td>
                        <td>{fmt(r.clubSpeed)}</td><td>{fmt(r.attack)}</td><td>{fmt(r.ballSpeed)}</td><td>{fmt(r.launch)}</td>
                        <td>{fmt(r.spin, 0)}</td>
                        <td style={miss ? { color: "var(--bad)", fontWeight: 600 } : undefined}>{fmt(r.carry)}</td>
                        <td>{fmt(r.total)}</td><td>{fmt(r.apex, 0)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </>
  );

  const trend = (
    <section className="panel">
      <h2 style={{ marginBottom: 14 }}>Over time</h2>
      <TrendPanel metrics={metrics} initial="carry" />
    </section>
  );

  const dispersion = (
    <section className="panel">
      <div className="panel-head">
        <h2>Dispersion</h2>
        <p className="sub">Where each shot finished, looking down the range from the left. Side-to-side miss is read off the TrackMan app.</p>
      </div>
      {hasSides ? <DispersionMap shots={mini} color={meta.color} label={meta.label} target={s.target} /> : <div className="empty">No side-to-side data yet. Add rows to <code>data/dispersion.csv</code>.</div>}
    </section>
  );

  const drillsPanel = (
    <>
      {club.length === 0 && <div className="empty">No drills picked for this club. The plan favors the clubs that missed the target most. See <a href="/drills" style={{ textDecoration: "underline" }}>Drills and goals</a>.</div>}
      {club.map((d, i) => (
        <section className="panel drill" key={i}>
          <h2>{d.title}</h2>
          <p className="sub">{d.why}</p>
          <ol>{d.steps.map((st, k) => <li key={k}>{st}</li>)}</ol>
          <p className="measure">{d.measure}</p>
        </section>
      ))}
      {goals.length > 0 && (
        <section className="panel">
          <h2 style={{ marginBottom: 6 }}>Goals for this club</h2>
          {goals.map(({ goal, current, met, pct }) => {
            const m = METRICS[goal.metric as MetricKey];
            return (
              <div className="goal" key={goal.id}>
                <div><h3>{goal.title ?? m.label}</h3><p className="meta">Goal: {goal.direction === "up" ? "reach" : "get down to"} {fmt(goal.target, m.digits)}{m.unit === "%" ? "%" : m.unit ? ` ${m.unit}` : ""}</p></div>
                <div><div className="bar"><i style={{ width: `${Number.isNaN(pct) ? 0 : pct * 100}%` }} /></div></div>
                <div className="val">{fmt(current, m.digits)}{m.unit === "%" ? "%" : ""} <small>{met ? "goal met" : "now"}</small></div>
              </div>
            );
          })}
        </section>
      )}
    </>
  );

  return (
    <div className="stack">
      <header className="page-head" style={{ marginBottom: 20 }}>
        <h1><span className="dot" style={{ background: meta.color, display: "inline-block", marginRight: 12, verticalAlign: "middle" }} />{meta.label}</h1>
        <p className="sub">{meta.model ? `${meta.model}. ` : ""}{s.n} shots on {longDate(date)}{prev ? `, compared with ${longDate(prevD!)}` : ""}.</p>
      </header>
      <ClubTabs
        tabs={[{ id: "overview", label: "Overview" }, { id: "shots", label: "Shots" }, { id: "trend", label: "Trend" }, { id: "dispersion", label: "Dispersion" }, { id: "drills", label: "Drills" }]}
        panels={{ overview, shots: shotsPanel, trend, dispersion, drills: drillsPanel }}
      />
    </div>
  );
}

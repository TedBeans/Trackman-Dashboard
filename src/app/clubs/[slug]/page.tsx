import Link from "next/link";
import { notFound } from "next/navigation";
import ShotBars from "@/components/ShotBars";
import TrendPanel from "@/components/TrendPanel";
import { getData, getDispersion } from "@/lib/data";
import { clubStats, latestDate, previousDate } from "@/lib/stats";
import { buildMetrics } from "@/lib/trend";
import { dispersionKind, fmt, longDate, shortDate, signed } from "@/lib/format";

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
  const date = clubDates.includes(latestDate()) ? latestDate() : clubDates[clubDates.length - 1];
  const s = clubStats(date, meta.id)!;
  const prevD = previousDate(date, meta.id);
  const prev = prevD ? clubStats(prevD, meta.id) : null;
  const rows = shots.filter((x) => x.date === date && x.club === meta.id).sort((a, b) => a.shot - b.shot);
  const metrics = buildMetrics([meta.id], ["carry", "total", "carry_sd", "hit_pct", "from_target", "spin", "launch", "smash", "ball_speed", "club_speed"], true);
  const shotsImgs = clubDates.flatMap((d) => getDispersion(d, meta.slug).map((src) => ({ d, src })));
  const diff = (a: number | null, b: number | null | undefined, d = 1) => (prev && a !== null && b !== null && b !== undefined ? <small>{signed(a - b, d)}</small> : null);

  return (
    <div className="stack">
      <header className="page-head">
        <h1><span className="dot" style={{ background: meta.color, display: "inline-block", marginRight: 12, verticalAlign: "middle" }} />{meta.label}</h1>
        <p className="sub">
          {meta.model ? `${meta.model}. ` : ""}{s.n} shots on {longDate(date)}{prev ? `, compared with ${longDate(prevD!)}` : ""}.
        </p>
      </header>

      <section className="panel">
        <div className="facts">
          <div className="fact"><span className="v">{fmt(s.carry)}<small>yds {diff(s.carry, prev?.carry)}</small></span><span className="l">Average carry</span></div>
          <div className="fact"><span className="v">{fmt(s.total)}<small>yds {diff(s.total, prev?.total)}</small></span><span className="l">Average total</span></div>
          <div className="fact"><span className="v">{fmt(s.carrySd)}<small>yds {diff(s.carrySd, prev?.carrySd)}</small></span><span className="l">Carry spread (SD)</span></div>
          <div className="fact"><span className="v">{s.hitPct === null ? "—" : s.hitPct}<small>% {diff(s.hitPct, prev?.hitPct, 0)}</small></span><span className="l">Hit{s.target ? ` (${s.target}-yd target)` : ""}</span></div>
          <div className="fact"><span className="v">{fmt(s.fromTarget)}<small>yds {diff(s.fromTarget, prev?.fromTarget)}</small></span><span className="l">From target</span></div>
          <div className="fact"><span className="v">{fmt(s.smash, 2)}</span><span className="l">Smash factor</span></div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Carry, shot by shot</h2>
          <p className="sub">Red bars carried under 80% of the median.</p>
        </div>
        <ShotBars carries={rows.map((r) => r.carry)} color={meta.color} median={s.carryMedian} />
      </section>

      <section className="panel">
        <h2 style={{ marginBottom: 14 }}>Over time</h2>
        <TrendPanel metrics={metrics} initial="carry" />
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Dispersion</h2>
          <p className="sub">Screenshots from the TrackMan app.</p>
        </div>
        {shotsImgs.length ? (
          <div className="gallery">
            {shotsImgs.map(({ d, src }) => (
              <figure className="shot-img" key={src}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`${meta.label} dispersion by ${dispersionKind(src).toLowerCase() || "shot"}, ${shortDate(d)}`} loading="lazy" />
                <figcaption><span className="dot" style={{ background: meta.color }} />{shortDate(d)}{dispersionKind(src) ? `, ${dispersionKind(src).toLowerCase()} distance` : ""}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="empty">No dispersion screenshots for this club yet. Add one at <code>public/dispersion/{date}/{meta.slug}.png</code> and it will show up here and on the <Link href="/dispersion" style={{ textDecoration: "underline" }}>Dispersion</Link> page.</div>
        )}
      </section>

      <section className="panel">
        <h2 style={{ marginBottom: 14 }}>Every shot</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Shot</th><th>Club mph</th><th>Attack°</th><th>Ball mph</th><th>Launch°</th><th>Spin rpm</th><th>Carry</th><th>Total</th><th>Apex ft</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const miss = r.carry < s.carryMedian * 0.8;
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
    </div>
  );
}

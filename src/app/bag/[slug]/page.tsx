import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getData } from "@/lib/data";
import { goodDetail } from "@/lib/stats";
import { fmt, longDate } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() {
  return getData().clubs.map((c) => ({ slug: c.slug }));
}

export default async function BagClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { clubs, shots, dates } = getData();
  const club = clubs.find((c) => c.slug === slug);
  if (!club) notFound();
  const days = dates.filter((d) => shots.some((s) => s.date === d && s.club === club.id)).reverse();

  const perDay = days.map((d) => {
    const rows = shots.filter((s) => s.date === d && s.club === club.id).sort((a, b) => a.shot - b.shot);
    return { d, rows, det: goodDetail(rows) };
  });
  const total = perDay.reduce((n, x) => n + x.rows.length, 0);
  const good = perDay.reduce((n, x) => n + x.det.shots.filter((s) => s.good).length, 0);

  return (
    <div className="stack">
      <p style={{ margin: 0 }}><Link href="/bag" style={{ textDecoration: "underline" }}>All clubs</Link></p>
      <section className="panel">
        <div className="panel-head">
          <h2>{club.label}</h2>
          <p className="sub">{total ? `${good} of ${total} shots were good (${Math.round((good / total) * 100)}%).` : "No shots logged yet."} Newest session first. Shots that were left out show the reason.</p>
        </div>
      </section>

      {perDay.map(({ d, rows, det }) => {
        const g = det.shots.filter((s) => s.good).length;
        return (
          <section className="panel" key={d}>
            <div className="panel-head">
              <h2>{longDate(d)}</h2>
              <p className="sub">{g} of {rows.length} good.{" "}
                {det.few
                  ? "Fewer than 5 shots, so all count as good."
                  : <>Median carry {fmt(det.medCarry)} (good: {fmt(det.medCarry - det.carryTol)} to {fmt(det.medCarry + det.carryTol)}).{" "}
                    {det.medSpin !== null && det.spinTol !== null ? <>Median spin {fmt(det.medSpin, 0)} (good: {fmt(det.medSpin - det.spinTol, 0)} to {fmt(det.medSpin + det.spinTol, 0)}).{" "}</> : null}
                    Median roll {fmt(det.medRoll)} (good: within {fmt(det.rollTol)}).</>}
              </p>
            </div>
            <div className="table-wrap">
              <table className="shots">
                <thead>
                  <tr><th>Shot</th><th>Call</th><th>Carry</th><th>Spin</th><th>Roll</th></tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const x = det.shots[i];
                    return (
                      <Fragment key={r.shot}>
                        <tr style={x.reasons.length ? { background: "color-mix(in srgb, var(--bad) 7%, transparent)" } : undefined}>
                          <td className="num-muted" style={x.reasons.length ? { borderBottom: 0 } : undefined}>{r.shot}</td>
                          <td style={{ color: x.good ? "var(--good)" : "var(--bad)", fontWeight: 600, ...(x.reasons.length ? { borderBottom: 0 } : {}) }}>{x.good ? "Good" : "Left out"}</td>
                          <td style={x.reasons.length ? { borderBottom: 0 } : undefined}>{fmt(r.carry)}</td>
                          <td style={x.reasons.length ? { borderBottom: 0 } : undefined}>{fmt(r.spin, 0)}</td>
                          <td style={x.reasons.length ? { borderBottom: 0 } : undefined}>{fmt(r.total - r.carry)}</td>
                        </tr>
                        {x.reasons.length > 0 && (
                          <tr style={{ background: "color-mix(in srgb, var(--bad) 7%, transparent)" }}>
                            <td />
                            <td colSpan={4} style={{ textAlign: "left", whiteSpace: "normal", color: "var(--muted)", fontSize: 13, paddingTop: 0 }}>{x.reasons.join(". ")}.</td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

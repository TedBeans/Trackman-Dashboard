import Link from "next/link";

type Row = { id: string; slug: string; label: string; color: string; good: boolean[] };

/** Shots hit and good-shot rate for every club, weakest first. */
export default function BagAnalysis({ rows }: { rows: Row[] }) {
  const data = rows
    .map((r) => {
      const n = r.good.length;
      const g = r.good.filter(Boolean).length;
      return { id: r.id, slug: r.slug, label: r.label, color: r.color, n, g, pct: n ? g / n : 0 };
    })
    .sort((a, b) => a.pct - b.pct);
  const total = data.reduce((s, d) => s + d.n, 0);
  const good = data.reduce((s, d) => s + d.g, 0);
  const overall = total ? Math.round((good / total) * 100) : 0;
  // Focus picks only clubs with enough shots to mean something.
  const focus = new Set(data.filter((d) => d.n >= 15).slice(0, 3).map((d) => d.id));

  return (
    <>
      <div className="facts" style={{ marginBottom: 18 }}>
        <div className="fact"><span className="v">{total}</span><small className="sub">shots hit</small></div>
        <div className="fact"><span className="v">{good}</span><small className="sub">good shots</small></div>
        <div className="fact"><span className="v">{overall}<small>%</small></span><small className="sub">good shot rate</small></div>
      </div>
      <div className="table-wrap">
        <table className="bag">
          <thead>
            <tr><th>Club</th><th>Shots</th><th>Good</th><th>Good %</th></tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.id}>
                <td>
                  <div className="club-cell">
                    <span style={{ width: 9, height: 9, borderRadius: 99, background: d.color, display: "inline-block" }} />
                    <Link href={`/bag/${d.slug}`} style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>{d.label}</Link>
                  </div>
                  {focus.has(d.id) && <span className="delta bad">Needs the most work</span>}
                  {d.n < 15 && <span className="delta">Only {d.n} shots so far</span>}
                </td>
                <td>{d.n}</td>
                <td>{d.g}</td>
                <td>
                  <b style={{ fontWeight: 600 }}>{Math.round(d.pct * 100)}%</b>
                  <div className="bar" aria-hidden="true" style={{ marginTop: 5 }}><i style={{ width: `${Math.max(d.pct * 100, 2)}%`, background: d.color }} /></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

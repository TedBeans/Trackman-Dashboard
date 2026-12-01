"use client";
import { useState } from "react";

export type Entry = {
  date: string; club: string; label: string; color: string;
  carries: number[];
  m: { carry: number; total: number; sd: number; hit: number | null; from: number | null; spin: number; launch: number; smash: number; ball: number; clubSpeed: number; apex: number };
};

const ROWS: { k: keyof Entry["m"]; label: string; unit: string; d: number; better?: "up" | "down" }[] = [
  { k: "carry", label: "Carry", unit: "yds", d: 1 },
  { k: "total", label: "Total", unit: "yds", d: 1 },
  { k: "sd", label: "Carry spread (SD)", unit: "yds", d: 1, better: "down" },
  { k: "hit", label: "Hit", unit: "%", d: 0, better: "up" },
  { k: "from", label: "From target", unit: "yds", d: 1, better: "down" },
  { k: "clubSpeed", label: "Club speed", unit: "mph", d: 1 },
  { k: "ball", label: "Ball speed", unit: "mph", d: 1 },
  { k: "smash", label: "Smash factor", unit: "", d: 2, better: "up" },
  { k: "launch", label: "Launch", unit: "°", d: 1 },
  { k: "spin", label: "Spin", unit: "rpm", d: 0 },
  { k: "apex", label: "Apex", unit: "ft", d: 0 },
];

const nf = (v: number | null, d: number) => (v === null || Number.isNaN(v) ? "—" : v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
const dl = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

function Strip({ a, b, hollow }: { a: Entry; b: Entry; hollow: boolean }) {
  const W = 760, L = 150, R = 20, ROW = 56, T = 28;
  const all = [...a.carries, ...b.carries];
  const lo = Math.floor((Math.min(...all) - 5) / 10) * 10, hi = Math.ceil((Math.max(...all) + 5) / 10) * 10;
  const x = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  const ticks: number[] = [];
  const step = (hi - lo) > 120 ? 40 : (hi - lo) > 60 ? 20 : 10;
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  const rows = [{ e: a, y: T + ROW / 2, ring: false }, { e: b, y: T + ROW * 1.5, ring: hollow }];
  const mean = (c: number[]) => c.reduce((p, q) => p + q, 0) / c.length;
  return (
    <svg viewBox={`0 0 ${W} ${T + ROW * 2 + 8}`} role="img" aria-label="Carry distribution for each side" style={{ width: "100%", height: "auto" }}>
      <g className="grid axis">{ticks.map((v) => (<g key={v}><line x1={x(v)} x2={x(v)} y1={T - 8} y2={T + ROW * 2} /><text x={x(v)} y={T - 14} textAnchor="middle">{v}</text></g>))}</g>
      {rows.map(({ e, y, ring }) => (
        <g key={e.date + e.club}>
          <text x={L - 14} y={y + 4.5} textAnchor="end" style={{ fill: "var(--text)", fontSize: 13.5, fontWeight: 600 }}>{e.label}</text>
          {e.carries.map((c, i) => (
            <circle key={i} cx={x(c)} cy={y + ((i % 5) - 2) * 3.2} r={4} fill={ring ? "none" : e.color} fillOpacity={0.7} stroke={e.color} strokeWidth={ring ? 1.75 : 0} />
          ))}
          <circle cx={x(mean(e.carries))} cy={y} r={7} fill={e.color} stroke="var(--panel)" strokeWidth={2.5} />
        </g>
      ))}
    </svg>
  );
}

export default function ComparePanel({ entries }: { entries: Entry[] }) {
  const clubs = [...new Map(entries.map((e) => [e.club, e.label])).entries()];
  const dates = [...new Set(entries.map((e) => e.date))].sort().reverse();
  const canTime = entries.some((e) => entries.filter((x) => x.club === e.club).length > 1);

  const [mode, setMode] = useState<"clubs" | "time">("clubs");
  const [date, setDate] = useState(dates[0]);
  const [c1, setC1] = useState(clubs[Math.min(3, clubs.length - 1)][0]);
  const [c2, setC2] = useState(clubs[Math.min(4, clubs.length - 1)][0]);
  const timeClubs = clubs.filter(([id]) => entries.filter((x) => x.club === id).length > 1);
  const [tc, setTc] = useState(timeClubs[0]?.[0] ?? clubs[0][0]);
  const tcDates = entries.filter((e) => e.club === tc).map((e) => e.date).sort().reverse();
  const [d1, setD1] = useState(tcDates[1] ?? tcDates[0]);
  const [d2, setD2] = useState(tcDates[0]);

  const find = (d: string, c: string) => entries.find((e) => e.date === d && e.club === c);
  const A = mode === "clubs" ? find(date, c1) : find(d1, tc);
  const B = mode === "clubs" ? find(date, c2) : find(d2, tc);
  const withDate = (e: Entry) => (mode === "time" ? { ...e, label: `${e.label} ${dl(e.date)}` } : e);

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <div className="seg" role="group" aria-label="Comparison type">
            <button aria-pressed={mode === "clubs"} onClick={() => setMode("clubs")}>Club vs club</button>
            <button aria-pressed={mode === "time"} onClick={() => setMode("time")} disabled={!canTime} title={canTime ? "" : "Needs two sessions of the same club"}>Same club, two days</button>
          </div>
          {mode === "clubs" ? (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <select aria-label="Session" value={date} onChange={(e) => setDate(e.target.value)}>{dates.map((d) => <option key={d} value={d}>{dl(d)}</option>)}</select>
              <select aria-label="First club" value={c1} onChange={(e) => setC1(e.target.value)}>{clubs.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
              <select aria-label="Second club" value={c2} onChange={(e) => setC2(e.target.value)}>{clubs.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <select aria-label="Club" value={tc} onChange={(e) => { setTc(e.target.value); const ds = entries.filter((x) => x.club === e.target.value).map((x) => x.date).sort().reverse(); setD1(ds[1] ?? ds[0]); setD2(ds[0]); }}>{timeClubs.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
              <select aria-label="Earlier session" value={d1} onChange={(e) => setD1(e.target.value)}>{tcDates.map((d) => <option key={d} value={d}>{dl(d)}</option>)}</select>
              <select aria-label="Later session" value={d2} onChange={(e) => setD2(e.target.value)}>{tcDates.map((d) => <option key={d} value={d}>{dl(d)}</option>)}</select>
            </div>
          )}
        </div>
        {A && B ? <Strip a={withDate(A)} b={withDate(B)} hollow={mode === "time"} /> : <div className="empty">Pick two to compare.</div>}
        <div className="legend-row"><span><i className="key-dot" /> Each shot</span><span><svg width="14" height="14"><circle cx="7" cy="7" r="5.5" fill="var(--text)" stroke="var(--panel)" strokeWidth="2" /></svg> Average carry</span>{mode === "time" && <span>Hollow dots are the second day</span>}</div>
      </section>

      {A && B && (
        <section className="panel">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Metric</th><th>{withDate(A).label}</th><th>{withDate(B).label}</th><th>Difference</th></tr></thead>
              <tbody>
                {ROWS.map((r) => {
                  const a = A.m[r.k] as number | null, b = B.m[r.k] as number | null;
                  const diff = a === null || b === null || Number.isNaN(a) || Number.isNaN(b) ? null : b - a;
                  const good = diff === null || !r.better || Math.abs(diff) < 1e-9 ? null : r.better === "up" ? diff > 0 : diff < 0;
                  return (
                    <tr key={r.k}>
                      <td>{r.label}{r.unit ? <span className="num-muted"> {r.unit}</span> : null}</td>
                      <td>{nf(a, r.d)}</td><td>{nf(b, r.d)}</td>
                      <td style={{ color: good === null ? "var(--muted)" : good ? "var(--good)" : "var(--bad)" }}>{diff === null ? "—" : `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${nf(Math.abs(diff), r.d)}`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="sub" style={{ marginTop: 12, fontSize: 13.5 }}>Difference is the second column minus the first. Green and red only appear where lower or higher is clearly better.</p>
        </section>
      )}
    </div>
  );
}

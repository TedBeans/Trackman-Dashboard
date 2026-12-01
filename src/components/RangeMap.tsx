"use client";
import { useState } from "react";

type Pt = { d: number; s: number };
export type RangeClub = {
  id: string; slug: string; label: string; short: string; color: string;
  target: number | null; hitPct: number | null; fromTarget: number | null;
  carry: Pt[]; total: Pt[];
};

const W = 760, L = 46, R = 14, T = 16, B = 34;
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };

function shape(pts: Pt[]) {
  const ds = pts.map((p) => p.d), ss = pts.map((p) => p.s);
  const mD = mean(ds), mS = mean(ss), a = sd(ds) ** 2, c = sd(ss) ** 2;
  const b = mean(pts.map((p) => (p.d - mD) * (p.s - mS)));
  const tr = a + c, det = a * c - b * b, disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  return { mD, mS, sdD: Math.sqrt(a), sdS: Math.sqrt(c), l1: tr / 2 + disc, l2: Math.max(tr / 2 - disc, 0.25), ang: 0.5 * Math.atan2(2 * b, a - c) };
}

export default function RangeMap({ clubs }: { clubs: RangeClub[] }) {
  const [mode, setMode] = useState<"carry" | "total">("carry");
  const [sel, setSel] = useState(clubs[0]?.id);
  const shapes = clubs.map((c) => ({ c, sh: shape(c[mode]) }));
  const plotW = W - L - R;

  const lo = Math.max(0, Math.floor(Math.min(...shapes.map(({ sh }) => sh.mD - 1.5 * Math.sqrt(sh.l1))) / 25) * 25);
  const hi = Math.ceil(Math.max(...shapes.map(({ sh }) => sh.mD + 1.5 * Math.sqrt(sh.l1))) / 25) * 25;
  const span = hi - lo;
  const half = Math.max(48, ...shapes.map(({ sh }) => Math.abs(sh.mS) + 1.5 * Math.sqrt(sh.l1) * 0.8 + 3));
  const k = plotW / span;
  const plotH = Math.min(520, Math.max(340, 2 * half * k));
  const H = T + plotH + B;
  const x = (v: number) => L + (v - lo) * k;
  const cy0 = T + plotH / 2;
  const ky = plotH / (2 * half);
  const kk = Math.min(k, ky); // ellipses are drawn at equal scale where they fit
  const xt: number[] = [];
  for (let v = lo; v <= hi; v += 25) xt.push(v);

  const picked = shapes.find(({ c }) => c.id === sel) ?? shapes[0];
  const ordered = [...shapes].sort((a, b) => b.sh.mD - a.sh.mD);
  const gaps = ordered.slice(0, -1).map((o, i) => ({ from: o.c.short, to: ordered[i + 1].c.short, fromLabel: o.c.label, toLabel: ordered[i + 1].c.label, gap: o.sh.mD - ordered[i + 1].sh.mD, below: ordered[i + 1].c.id }));
  const nonDriver = gaps.filter((g) => g.from !== "Driver");
  const widest = [...nonDriver].sort((a, b) => b.gap - a.gap)[0];

  return (
    <div className="split">
      <div className="panel">
        <div className="panel-head" style={{ marginBottom: 12 }}>
          <div className="chips" role="group" aria-label="Club">
            {clubs.map((c) => (
              <button key={c.id} className={`chipbtn ${c.id === sel ? "sel" : ""}`} aria-pressed={c.id === sel} onClick={() => setSel(c.id)}>
                <span className="dot" style={{ background: c.color }} />{c.short}
              </button>
            ))}
          </div>
          <div className="seg" role="group" aria-label="Distance measure">
            {(["carry", "total"] as const).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m === "carry" ? "Carry" : "Total"}</button>)}
          </div>
        </div>
        <div className="chart range">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Every club on one range: average ${mode} and spread`}>
            <rect x={L} y={T} width={plotW} height={plotH} rx={8} className="dmap-bg" />
            {xt.map((v, i) => i % 2 === 0 && i < xt.length - 1 && <rect key={`s${v}`} x={x(v)} y={T} width={x(v + 25) - x(v)} height={plotH} className="dmap-stripe" />)}
            {xt.map((v) => <line key={v} x1={x(v)} x2={x(v)} y1={T} y2={T + plotH} className="dmap-grid" />)}
            <line x1={L} x2={L + plotW} y1={cy0} y2={cy0} className="dmap-center" />
            {[...shapes].sort((a) => (a.c.id === sel ? 1 : -1)).map(({ c, sh }) => {
              const on = c.id === sel;
              const rx = 1.5 * Math.sqrt(sh.l1) * kk, ry = 1.5 * Math.sqrt(sh.l2) * kk;
              const cx = x(sh.mD), cy = cy0 + sh.mS * kk;
              return (
                <g key={c.id} onClick={() => setSel(c.id)} style={{ cursor: "pointer" }}>
                  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${(sh.ang * 180) / Math.PI} ${cx} ${cy})`} fill={c.color} fillOpacity={on ? 0.28 : 0.06} stroke={c.color} strokeOpacity={on ? 1 : 0.45} strokeWidth={on ? 2.5 : 1.2} />
                  <circle cx={cx} cy={cy} r={on ? 6 : 4.5} fill={c.color} stroke="var(--map-bg)" strokeWidth={2} />
                  {on && c.target !== null && <circle cx={x(c.target)} cy={cy0} r={9} fill="none" className="dmap-target" />}
                  <text x={cx} y={cy - Math.max(ry, 8) - 10} textAnchor="middle" fontSize={13} fontWeight={600} fillOpacity={on ? 1 : 0.85} fill={c.color}>{c.short}</text>
                </g>
              );
            })}
            <g className="axis">
              {xt.filter((_, i) => i % 2 === 0).map((v) => <text key={v} x={x(v)} y={T + plotH + 20} textAnchor="middle">{v}</text>)}
              <text x={L + plotW} y={T + plotH + 36} textAnchor="end">Distance, yds</text>
              <text x={L - 10} y={T + 12} textAnchor="end" className="dmap-side">Left</text>
              <text x={L - 10} y={T + plotH - 4} textAnchor="end" className="dmap-side">Right</text>
            </g>
          </svg>
        </div>
        <p className="sub" style={{ marginTop: 10, fontSize: 13 }}>Each ellipse covers about two-thirds of that club&apos;s shots. The ring marks the selected club&apos;s target.</p>
      </div>

      <aside className="panel" style={{ display: "grid", gap: 16 }}>
        <h2 style={{ display: "flex", alignItems: "center", gap: 10 }}><span className="dot" style={{ background: picked.c.color, width: 12, height: 12 }} />{picked.c.label}</h2>
        <div style={{ display: "grid", gap: 8 }}>
          <div className="kv"><span>Average {mode}</span><span>{picked.sh.mD.toFixed(1)} yds</span></div>
          <div className="kv"><span>Hit{picked.c.target ? ` (${picked.c.target}-yd target)` : ""}</span><span>{picked.c.hitPct ?? "—"}%</span></div>
          <div className="kv"><span>From target</span><span>{picked.c.fromTarget?.toFixed(1) ?? "—"} yds</span></div>
          <div className="kv"><span>Side spread (SD)</span><span>{picked.sh.sdS.toFixed(1)} yds</span></div>
          <div className="kv"><span>Distance spread (SD)</span><span>{picked.sh.sdD.toFixed(1)} yds</span></div>
          <a href={`/clubs/${picked.c.slug}`} style={{ color: "var(--chalk)", fontWeight: 600, fontSize: 13 }}>Open {picked.c.short}</a>
        </div>
        <div style={{ height: 1, background: "var(--line)" }} />
        <h3 style={{ color: "var(--muted)", fontWeight: 500, fontSize: 14 }}>Gaps between clubs ({mode})</h3>
        <div style={{ display: "grid", gap: 8 }}>
          {gaps.map((g) => <div className="kv" key={g.from}><span>{g.from} to {g.to}</span><span className={widest && g.from === widest.from && g.gap > 30 ? "bad" : ""}>{g.gap.toFixed(0)} yds</span></div>)}
        </div>
        {widest && widest.gap > 30 && <p className="empty" style={{ padding: 12, fontSize: 13 }}>Biggest hole: {widest.fromLabel} to {widest.toLabel}, {widest.gap.toFixed(0)} yds with no club in between.</p>}
      </aside>
    </div>
  );
}

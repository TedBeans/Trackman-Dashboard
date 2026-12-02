"use client";
import { useId, useState } from "react";

export type MapShot = { n: number; carry: number; total: number; sideCarry: number | null; sideTotal: number | null };

type Props = {
  shots: MapShot[];
  color: string;
  label: string;
  target: number | null;
  /** Shown in the chart's description for screen readers, e.g. "Dec 1". */
  title?: string;
  /** Map only, no headline numbers or legend (used where the page already shows them). */
  compact?: boolean;
};

const W = 640, L = 64, R = 18, T = 26, B = 52;
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const niceStep = (span: number) => (span <= 60 ? 5 : span <= 140 ? 10 : 25);

export default function DispersionMap({ shots, color, label, target, title, compact }: Props) {
  const cid = `clip-${useId().replace(/\W/g, "")}`;
  const [mode, setMode] = useState<"carry" | "total">("carry");
  const [hover, setHover] = useState<number | null>(null);

  const pts = shots
    .map((s) => ({ n: s.n, d: mode === "carry" ? s.carry : s.total, side: mode === "carry" ? s.sideCarry : s.sideTotal }))
    .filter((p): p is { n: number; d: number; side: number } => p.side !== null);
  if (pts.length === 0) return <div className="empty">No side-to-side data for this club yet.</div>;

  const ds = pts.map((p) => p.d), ss = pts.map((p) => p.side);
  const plotW = W - L - R;
  const mD = mean(ds), mS = mean(ss);

  // Distance runs up the page, side-to-side runs across. Same scale on both axes, so the cloud keeps its real shape.
  const lo0 = Math.min(...ds, target ?? Infinity), hi0 = Math.max(...ds, target ?? -Infinity);
  let half = Math.max(15, Math.max(...ss.map(Math.abs)) + 5, Math.abs(mS) + 2 * sd(ss) + 4);
  let span = Math.max(hi0 - lo0 + 16, 40);
  const hMin = 380, hMax = 640;
  let plotH = (plotW * span) / (2 * half);
  if (plotH < hMin) { span = (hMin * 2 * half) / plotW; plotH = hMin; }
  if (plotH > hMax) { half = (plotW * span) / (2 * hMax); plotH = hMax; }
  const k = plotW / (2 * half);
  const mid = (lo0 + hi0) / 2;
  const d0 = mid - span / 2;
  const H = T + plotH + B;
  const x = (s: number) => L + plotW / 2 + s * k;
  const y = (d: number) => T + plotH - (d - d0) * k;

  const step = niceStep(span);
  const dt: number[] = [];
  for (let v = Math.ceil(d0 / step) * step; v <= d0 + span; v += step) dt.push(v);
  const latStep = half > 40 ? 20 : 10;
  const st: number[] = [];
  for (let v = -Math.floor(half / latStep) * latStep; v <= half; v += latStep) st.push(v);

  // 2-sigma ellipse of the cloud, worked out in screen space: about 86% of shots for a normal spread.
  let ell: { rx: number; ry: number; rot: number } | null = null;
  if (pts.length >= 4) {
    const xs = pts.map((p) => p.side * k), yy = pts.map((p) => -p.d * k);
    const a = sd(xs) ** 2, c = sd(yy) ** 2, mx = mean(xs), my = mean(yy);
    const b = mean(xs.map((v, i) => (v - mx) * (yy[i] - my)));
    const tr = a + c, det = a * c - b * b, disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
    const l1 = tr / 2 + disc, l2 = Math.max(tr / 2 - disc, 0.25);
    ell = { rx: 2 * Math.sqrt(l1), ry: 2 * Math.sqrt(l2), rot: (0.5 * Math.atan2(2 * b, a - c) * 180) / Math.PI };
  }

  const h = hover !== null ? pts[hover] : null;
  const tipX = h ? (x(h.side) / W) * 100 : 0;
  const tipY = h ? (y(h.d) / H) * 100 : 0;
  const side = (v: number) => (Math.abs(v) < 0.5 ? "on line" : `${Math.abs(v).toFixed(1)} yds ${v < 0 ? "left" : "right"}`);

  const toggle = (
    <div className="seg" role="group" aria-label="Distance measure">
      {(["carry", "total"] as const).map((m) => (
        <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setHover(null); }}>{m === "carry" ? "Carry" : "Total"}</button>
      ))}
    </div>
  );

  const chart = (
    <div className="chart dmap">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} ${title ?? ""} dispersion map, ${mode} distance up the page and side-to-side miss across`}>
        <defs><clipPath id={cid}><rect x={L} y={T} width={plotW} height={plotH} rx={8} /></clipPath></defs>
        <rect x={L} y={T} width={plotW} height={plotH} rx={8} className="dmap-bg" />
        <g clipPath={`url(#${cid})`}>
          {dt.slice(0, -1).map((v, i) => i % 2 === 0 && <rect key={v} x={L} y={y(v + step)} width={plotW} height={y(v) - y(v + step)} className="dmap-stripe" />)}
          {dt.map((v) => <line key={`d${v}`} x1={L} x2={L + plotW} y1={y(v)} y2={y(v)} className="dmap-grid" />)}
          {st.filter((v) => v !== 0).map((v) => <line key={`s${v}`} x1={x(v)} x2={x(v)} y1={T} y2={T + plotH} className="dmap-grid" />)}
          <line x1={x(0)} x2={x(0)} y1={T} y2={T + plotH} className="dmap-center" />
          {ell && <ellipse cx={x(mS)} cy={y(mD)} rx={ell.rx} ry={ell.ry} transform={`rotate(${ell.rot} ${x(mS)} ${y(mD)})`} fill={color} fillOpacity={0.14} stroke={color} strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="5 4" />}
          {target !== null && (
            <g>
              <line x1={L} x2={L + plotW} y1={y(target)} y2={y(target)} className="dmap-target" />
              <circle cx={x(0)} cy={y(target)} r={9} fill="none" className="dmap-target" />
              <circle cx={x(0)} cy={y(target)} r={2.5} className="dmap-target-dot" />
            </g>
          )}
          {pts.map((p, i) => (
            <g key={p.n} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === i ? null : i)}>
              <circle cx={x(p.side)} cy={y(p.d)} r={14} fill="transparent" />
              <circle cx={x(p.side)} cy={y(p.d)} r={hover === i ? 8.5 : 6.5} fill={color} fillOpacity={0.9} stroke="var(--map-bg)" strokeWidth={2} />
            </g>
          ))}
          <g pointerEvents="none">
            <line x1={x(mS) - 9} x2={x(mS) + 9} y1={y(mD)} y2={y(mD)} className="dmap-avg" />
            <line x1={x(mS)} x2={x(mS)} y1={y(mD) - 9} y2={y(mD) + 9} className="dmap-avg" />
          </g>
        </g>
        <g className="axis">
          {dt.map((v) => <text key={v} x={L - 10} y={y(v) + 4} textAnchor="end">{v}</text>)}
          <text x={L - 10} y={14} textAnchor="end" className="dmap-side">Yds</text>
          {st.map((v) => <text key={v} x={x(v)} y={T + plotH + 20} textAnchor="middle">{v === 0 ? "0" : Math.abs(v)}</text>)}
          <text x={L} y={T + plotH + 42} textAnchor="start" className="dmap-side">Left</text>
          <text x={L + plotW} y={T + plotH + 42} textAnchor="end" className="dmap-side">Right</text>
          {target !== null && <text x={L + plotW - 4} y={y(target) - 8} textAnchor="end" className="dmap-tlabel">Target {target}</text>}
        </g>
      </svg>

      {h && (
        <div className="tip" style={{ left: `${tipX}%`, top: `${tipY}%` }}>
          <b>Shot {h.n}</b>
          <div><span>{mode === "carry" ? "Carry" : "Total"}</span><span>{h.d.toFixed(1)} yds</span></div>
          <div><span>Miss</span><span>{side(h.side)}</span></div>
          {target !== null && <div><span>From target</span><span>{Math.hypot(h.d - target, h.side).toFixed(1)} yds</span></div>}
        </div>
      )}
    </div>
  );

  if (compact) {
    return (
      <div>
        <div style={{ marginBottom: 10 }}>{toggle}</div>
        {chart}
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 12 }}>{toggle}</div>
      <div className="dmap-layout">
        {chart}
        <div className="dmap-info">
          <div className="dmap-facts">
            <div className="fact"><span className="v">{mD.toFixed(0)}<small>yds</small></span><span className="l">Average {mode}</span></div>
            <div className="fact"><span className="v">{Math.abs(mS).toFixed(1)}<small>yds {Math.abs(mS) < 0.5 ? "" : mS < 0 ? "left" : "right"}</small></span><span className="l">Average miss</span></div>
            <div className="fact"><span className="v">{sd(ss).toFixed(1)}<small>yds</small></span><span className="l">Side spread (SD)</span></div>
            <div className="fact"><span className="v">{sd(ds).toFixed(1)}<small>yds</small></span><span className="l">Distance spread (SD)</span></div>
          </div>
          <div className="legend-row" style={{ flexDirection: "column", alignItems: "flex-start", margin: 0 }}>
            <span><svg width="14" height="14"><circle cx="7" cy="7" r="5.5" fill={color} /></svg> Shot. Tap or hover for numbers.</span>
            <span><svg width="22" height="14"><ellipse cx="11" cy="7" rx="9" ry="5.5" fill={color} fillOpacity={0.14} stroke={color} strokeDasharray="3 2" /></svg> Typical spread, about 86% of shots</span>
            <span><svg width="14" height="14"><path d="M2 7H12M7 2V12" stroke="var(--text)" strokeWidth="2" /></svg> Average</span>
            {target !== null && <span><svg width="14" height="14"><circle cx="7" cy="7" r="5.5" fill="none" stroke="var(--chalk)" strokeWidth="1.5" /></svg> Target</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

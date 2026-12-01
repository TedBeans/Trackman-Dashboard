"use client";
import { useState } from "react";

export type MapShot = { n: number; carry: number; total: number; sideCarry: number | null; sideTotal: number | null };

type Props = {
  shots: MapShot[];
  color: string;
  label: string;
  target: number | null;
  /** Shown above the map, e.g. "Dec 1". */
  title?: string;
  /** Hide the headline numbers (used where the page already shows them). */
  compact?: boolean;
};

const W = 1000, L = 58, R = 22, T = 18, B = 58;
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
const niceStep = (span: number) => (span <= 60 ? 5 : span <= 140 ? 10 : 25);

export default function DispersionMap({ shots, color, label, target, title, compact }: Props) {
  const [mode, setMode] = useState<"carry" | "total">("carry");
  const cid = `clip-${label.replace(/\W/g, "")}`;
  const [hover, setHover] = useState<number | null>(null);

  const pts = shots
    .map((s) => ({ n: s.n, d: mode === "carry" ? s.carry : s.total, side: mode === "carry" ? s.sideCarry : s.sideTotal }))
    .filter((p): p is { n: number; d: number; side: number } => p.side !== null);
  if (pts.length === 0) return <div className="empty">No side-to-side data for this club yet.</div>;

  const ds = pts.map((p) => p.d), ss = pts.map((p) => p.side);
  const plotW = W - L - R;

  // Equal scale on both axes, so the cloud is the shape of the real miss. The range grows to fit.
  const lo0 = Math.min(...ds, target ?? Infinity), hi0 = Math.max(...ds, target ?? -Infinity);
  const need = Math.max(12, Math.max(...ss.map(Math.abs)) + 5, Math.abs(mean(ss)) + 2 * sd(ss) + 4);
  let span = Math.max(hi0 - lo0 + 14, 40);
  const hMin = 250, hMax = 400;
  let half = need;
  let plotH = (plotW * 2 * half) / span;
  if (plotH < hMin) { half = (hMin * span) / (2 * plotW); plotH = hMin; }
  if (plotH > hMax) { span = (plotW * 2 * half) / hMax; plotH = hMax; }
  const mid = (lo0 + hi0) / 2;
  const x0 = mid - span / 2;
  const H = T + plotH + B;
  const x = (d: number) => L + ((d - x0) / span) * plotW;
  const y = (s: number) => T + plotH / 2 + (s / (2 * half)) * plotH;

  const step = niceStep(span);
  const xt: number[] = [];
  for (let v = Math.ceil(x0 / step) * step; v <= x0 + span; v += step) xt.push(v);
  const latStep = half > 40 ? 20 : 10;
  const yt: number[] = [];
  for (let v = -Math.floor(half / latStep) * latStep; v <= half; v += latStep) yt.push(v);

  const mD = mean(ds), mS = mean(ss);
  // 2-sigma ellipse of the (distance, side) cloud: about 86% of shots for a normal spread.
  let ell: { rx: number; ry: number; rot: number } | null = null;
  if (pts.length >= 4) {
    const a = sd(ds) ** 2, c = sd(ss) ** 2;
    const b = mean(pts.map((p) => (p.d - mD) * (p.side - mS)));
    const tr = a + c, det = a * c - b * b, disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
    const l1 = tr / 2 + disc, l2 = Math.max(tr / 2 - disc, 0.25);
    const ang = 0.5 * Math.atan2(2 * b, a - c);
    const sc = plotW / span;
    ell = { rx: 2 * Math.sqrt(l1) * sc, ry: 2 * Math.sqrt(l2) * sc, rot: (ang * 180) / Math.PI };
  }

  const bias = mS;
  const h = hover !== null ? pts[hover] : null;
  const tipX = h ? ((x(h.d) / W) * 100) : 0;
  const tipY = h ? ((y(h.side) / H) * 100) : 0;
  const side = (v: number) => (Math.abs(v) < 0.5 ? "on line" : `${Math.abs(v).toFixed(1)} yds ${v < 0 ? "left" : "right"}`);

  return (
    <div>
      <div className="panel-head" style={{ marginBottom: 10 }}>
        {!compact && <div className="facts" style={{ gap: "6px 30px" }}>
          <div className="fact"><span className="v">{mD.toFixed(0)}<small>yds</small></span><span className="l">Average {mode}</span></div>
          <div className="fact"><span className="v">{Math.abs(bias).toFixed(1)}<small>yds {Math.abs(bias) < 0.5 ? "" : bias < 0 ? "left" : "right"}</small></span><span className="l">Average miss</span></div>
          <div className="fact"><span className="v">{sd(ss).toFixed(1)}<small>yds</small></span><span className="l">Side spread (SD)</span></div>
          <div className="fact"><span className="v">{sd(ds).toFixed(1)}<small>yds</small></span><span className="l">Distance spread (SD)</span></div>
        </div>}
        <div className="seg" role="group" aria-label="Distance measure">
          {(["carry", "total"] as const).map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => { setMode(m); setHover(null); }}>{m === "carry" ? "Carry" : "Total"}</button>
          ))}
        </div>
      </div>

      <div className="chart dmap">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label} ${title ?? ""} dispersion map, ${mode} distance and side-to-side miss`}>
          <defs>
            <clipPath id={cid}><rect x={L} y={T} width={plotW} height={plotH} rx={8} /></clipPath>
          </defs>
          <rect x={L} y={T} width={plotW} height={plotH} rx={8} className="dmap-bg" />
          <g clipPath={`url(#${cid})`}>
            {/* mowing stripes: one band per grid step */}
            {xt.slice(0, -1).map((v, i) => i % 2 === 0 && <rect key={v} x={x(v)} y={T} width={x(v + step) - x(v)} height={plotH} className="dmap-stripe" />)}
            {yt.filter((v) => v !== 0).map((v) => <line key={`h${v}`} x1={L} x2={L + plotW} y1={y(v)} y2={y(v)} className="dmap-grid" />)}
            {xt.map((v) => <line key={`v${v}`} x1={x(v)} x2={x(v)} y1={T} y2={T + plotH} className="dmap-grid" />)}
            <line x1={L} x2={L + plotW} y1={y(0)} y2={y(0)} className="dmap-center" />
            {ell && <ellipse cx={x(mD)} cy={y(mS)} rx={ell.rx} ry={ell.ry} transform={`rotate(${ell.rot} ${x(mD)} ${y(mS)})`} fill={color} fillOpacity={0.14} stroke={color} strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="5 4" />}
            {target !== null && (
              <g>
                <line x1={x(target)} x2={x(target)} y1={T} y2={T + plotH} className="dmap-target" />
                <circle cx={x(target)} cy={y(0)} r={9} fill="none" className="dmap-target" />
                <circle cx={x(target)} cy={y(0)} r={2.5} className="dmap-target-dot" />
              </g>
            )}
            {pts.map((p, i) => (
              <g key={p.n} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <circle cx={x(p.d)} cy={y(p.side)} r={13} fill="transparent" />
                <circle cx={x(p.d)} cy={y(p.side)} r={hover === i ? 8.5 : 6.5} fill={color} fillOpacity={0.9} stroke="var(--map-bg)" strokeWidth={2} />
              </g>
            ))}
            {/* average */}
            <g pointerEvents="none">
              <line x1={x(mD) - 9} x2={x(mD) + 9} y1={y(mS)} y2={y(mS)} className="dmap-avg" />
              <line x1={x(mD)} x2={x(mD)} y1={y(mS) - 9} y2={y(mS) + 9} className="dmap-avg" />
            </g>
          </g>

          <g className="axis">
            {xt.map((v) => <text key={v} x={x(v)} y={T + plotH + 20} textAnchor="middle">{v}</text>)}
            <text x={L + plotW} y={T + plotH + 52} textAnchor="end">Distance, yds</text>
            {yt.map((v) => <text key={v} x={L - 10} y={y(v) + 4} textAnchor="end">{v === 0 ? "0" : Math.abs(v)}</text>)}
            <text x={L - 10} y={T - 4} textAnchor="end" className="dmap-side">Left</text>
            <text x={L - 10} y={T + plotH + 14} textAnchor="end" className="dmap-side">Right</text>
            {target !== null && <text x={x(target)} y={T + plotH + 52} textAnchor="middle" className="dmap-tlabel">Target {target}</text>}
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

      <div className="legend-row">
        <span><svg width="14" height="14"><circle cx="7" cy="7" r="5.5" fill={color} /></svg> Shot</span>
        <span><svg width="22" height="14"><ellipse cx="11" cy="7" rx="9" ry="5.5" fill={color} fillOpacity={0.14} stroke={color} strokeDasharray="3 2" /></svg> Typical spread (covers about 86% of shots)</span>
        <span><svg width="14" height="14"><path d="M2 7H12M7 2V12" stroke="var(--text)" strokeWidth="2" /></svg> Average</span>
        {target !== null && <span><svg width="14" height="14"><circle cx="7" cy="7" r="5.5" fill="none" stroke="var(--chalk)" strokeWidth="1.5" /></svg> Target</span>}
      </div>
    </div>
  );
}

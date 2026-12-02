"use client";
import { useEffect, useRef, useState } from "react";

export type LadderRow = {
  id: string;
  label: string;
  color: string;
  good: boolean[];
  carries: number[];
  totals: number[];
  target: number | null;
  hitPct: number | null;
  fromTarget: number | null;
};

const TOP = 34;
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);

export default function BagLadder({ rows }: { rows: LadderRow[] }) {
  const [mode, setMode] = useState<"carry" | "total">("carry");
  const [hover, setHover] = useState<number | null>(null);
  // Draw at the real pixel width so text stays readable on a phone.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(960);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(300, Math.round(el.clientWidth))));
    ro.observe(el);
    setW(Math.max(300, Math.round(el.clientWidth)));
    return () => ro.disconnect();
  }, []);
  const narrow = W < 620;
  const LEFT = narrow ? 70 : 128, RIGHT = narrow ? 40 : 132, ROW = narrow ? 42 : 48;
  const short = (l: string) => (narrow ? l.replace(" Gap Wedge", "").replace(" Wedge", "").replace(" Hybrid", "H").replace(" Iron", "i") : l);

  const pick = (r: LadderRow) => (mode === "carry" ? r.carries : r.totals);
  const hi = Math.max(...rows.flatMap((r) => [...pick(r), r.target ?? 0]));
  const max = Math.ceil((hi + 5) / 50) * 50;
  const plotW = W - LEFT - RIGHT;
  const x = (v: number) => LEFT + (v / max) * plotW;
  const H = TOP + rows.length * ROW + 6;
  const ticks = Array.from({ length: max / 50 + 1 }, (_, i) => i * 50);

  const goodVals = (r: LadderRow) => pick(r).filter((_, k) => r.good[k]);
  const avgs = rows.map((r) => mean(goodVals(r)));
  const h = hover !== null ? rows[hover] : null;

  return (
    <div>
      <div className="panel-head" style={{ marginBottom: 6 }}>
        <div className="legend-row" style={{ margin: 0 }}>
          <span><i className="key-dot" /> Good shot</span>
          <span><svg width="14" height="14"><circle cx="7" cy="7" r="3" fill="var(--faint)" fillOpacity="0.35" /></svg> Left out</span>
          <span><svg width="14" height="14"><circle cx="7" cy="7" r="5.5" fill="var(--text)" stroke="var(--panel)" strokeWidth="2" /></svg> Average of good shots</span>
          <span><i className="key-diamond" /> Target distance</span>
        </div>
        <div className="seg" role="group" aria-label="Distance measure">
          {(["carry", "total"] as const).map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m === "carry" ? "Carry" : "Total"}</button>
          ))}
        </div>
      </div>

      <div className="chart ladder" ref={box}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Bag ladder: ${mode} distance by club`}>
          <g className="grid axis">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={TOP - 6} y2={H - 4} />
                {t < max && <text x={x(t)} y={TOP - 14} textAnchor="middle">{t}</text>}
              </g>
            ))}
          </g>
          <g className="axis">
            <text x={W - RIGHT + (narrow ? 8 : 14)} y={TOP - 14}>Avg</text>
            {!narrow && <text x={W - 4} y={TOP - 14} textAnchor="end">Next club</text>}
          </g>

          {rows.map((r, i) => {
            const cy = TOP + i * ROW + ROW / 2;
            const vals = pick(r);
            const gv = goodVals(r);
            const lo = Math.min(...gv), up = Math.max(...gv);
            const gap = i < rows.length - 1 ? avgs[i] - avgs[i + 1] : null;
            const dim = hover !== null && hover !== i;
            return (
              <g key={r.id} opacity={dim ? 0.35 : 1} style={{ transition: "opacity .15s" }}>
                <text x={LEFT - 18} y={cy + 4.5} textAnchor="end" style={{ fill: "var(--text)", fontSize: 14, fontWeight: 600 }}>{short(r.label)}</text>
                <circle cx={LEFT - 8} cy={cy} r={4} fill={r.color} />
                <line x1={x(lo)} x2={x(up)} y1={cy} y2={cy} stroke={r.color} strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round" />
                {vals.map((v, k) => (
                  <circle key={k} cx={x(v)} cy={cy + ((k % 5) - 2) * 2.2} r={3} fill={r.color} fillOpacity={r.good[k] ? 0.6 : 0.14} />
                ))}
                {r.target !== null && (
                  <rect x={x(r.target) - 5} y={cy - 5} width={10} height={10} transform={`rotate(45 ${x(r.target)} ${cy})`} fill="none" stroke="var(--chalk)" strokeWidth={1.75} />
                )}
                <circle cx={x(avgs[i])} cy={cy} r={6.5} fill={r.color} stroke="var(--panel)" strokeWidth={2.5} />
                <text x={W - RIGHT + (narrow ? 8 : 14)} y={cy + 4.5} style={{ fill: "var(--text)", fontSize: 14, fontWeight: 600 }}>{avgs[i].toFixed(0)}</text>
                {!narrow && <text x={W - 4} y={cy + 4.5} textAnchor="end" style={{ fill: "var(--faint)", fontSize: 13 }}>{gap === null ? "" : `−${gap.toFixed(0)}`}</text>}
                <rect x={0} y={cy - ROW / 2} width={W} height={ROW} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${r.label}: average ${mode} ${avgs[i].toFixed(1)} yards`} />
              </g>
            );
          })}
        </svg>
        {h && hover !== null && (
          <div className="tip" style={{ left: `${(x(avgs[hover]) / W) * 100}%`, top: `${((TOP + hover * ROW + ROW / 2) / H) * 100}%` }}>
            <b>{h.label}</b>
            <div><span>Good shots</span><span>{goodVals(h).length} of {h.carries.length}</span></div>
            <div><span>Average {mode}</span><span>{avgs[hover].toFixed(1)} yds</span></div>
            <div><span>Good range</span><span>{Math.min(...goodVals(h)).toFixed(0)}–{Math.max(...goodVals(h)).toFixed(0)}</span></div>
            {h.target !== null && <div><span>Target</span><span>{h.target} yds</span></div>}
            {h.hitPct !== null && <div><span>Hit</span><span>{h.hitPct}%</span></div>}
            {h.fromTarget !== null && <div><span>From target</span><span>{h.fromTarget.toFixed(1)} yds</span></div>}
          </div>
        )}
      </div>
    </div>
  );
}

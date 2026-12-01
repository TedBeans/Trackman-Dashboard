"use client";
import { useMemo, useState } from "react";

export type TrendPoint = { date: string; value: number; lo?: number; hi?: number };
export type TrendSeries = { id: string; label: string; color: string; points: TrendPoint[] };
export type TrendMetric = { key: string; label: string; unit: string; digits: number; series: TrendSeries[] };

const W = 760, H = 280, L = 52, R = 96, T = 16, B = 34;
const day = 86400000;
const t = (iso: string) => new Date(iso + "T12:00:00").getTime();
const lab = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

function niceTicks(lo: number, hi: number, n = 4) {
  const span = hi - lo || 1;
  const raw = span / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const start = Math.floor(lo / step) * step;
  const out: number[] = [];
  for (let v = start; v <= hi + step * 0.01; v += step) out.push(+v.toFixed(6));
  return out;
}

export default function TrendPanel({ metrics, initial }: { metrics: TrendMetric[]; initial?: string }) {
  const [key, setKey] = useState(initial ?? metrics[0].key);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const m = metrics.find((x) => x.key === key) ?? metrics[0];
  const series = m.series.filter((s) => s.points.length);

  const model = useMemo(() => {
    const all = series.flatMap((s) => s.points);
    const dates = [...new Set(all.map((p) => p.date))].sort();
    const vals = all.flatMap((p) => [p.value, p.lo ?? p.value, p.hi ?? p.value]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = (hi - lo || Math.abs(hi) * 0.1 || 1) * 0.12;
    lo -= pad; hi += pad;
    if (Math.min(...vals) >= 0 && lo < 0) lo = 0;
    const ticks = niceTicks(lo, hi);
    const step = ticks.length > 1 ? ticks[1] - ticks[0] : 1;
    return { dates, lo: Math.min(lo, ticks[0]), hi: Math.max(hi, ticks[ticks.length - 1]), ticks, step };
  }, [series]);

  if (!series.length) return <div className="empty">No data for this metric yet.</div>;

  const t0 = t(model.dates[0]) - (model.dates.length === 1 ? 3 * day : 0);
  const t1 = t(model.dates[model.dates.length - 1]) + (model.dates.length === 1 ? 3 * day : 0);
  const x = (iso: string) => L + ((t(iso) - t0) / (t1 - t0 || 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - model.lo) / (model.hi - model.lo)) * (H - T - B);
  const f = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: m.digits, maximumFractionDigits: m.digits });
  const tickDigits = model.step >= 1 ? 0 : model.step >= 0.1 ? 1 : 2;
  const ft = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: tickDigits, maximumFractionDigits: tickDigits });
  const direct = series.length <= 4;

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = model.dates[0], d = Infinity;
    for (const dt of model.dates) { const dd = Math.abs(x(dt) - px); if (dd < d) { d = dd; best = dt; } }
    setHoverDate(best);
  }

  const hoverRows = hoverDate ? series.map((s) => ({ s, p: s.points.find((p) => p.date === hoverDate) })).filter((r) => r.p) : [];
  const xTicks = model.dates.length <= 8 ? model.dates : model.dates.filter((_, i) => i % Math.ceil(model.dates.length / 8) === 0);

  return (
    <div>
      <div className="panel-head" style={{ marginBottom: 10 }}>
        <div className="seg" role="group" aria-label="Metric" style={{ flexWrap: "wrap" }}>
          {metrics.map((mm) => (
            <button key={mm.key} aria-pressed={mm.key === key} onClick={() => setKey(mm.key)}>{mm.label}</button>
          ))}
        </div>
        <span className="sub">{m.unit ? `${m.label}, ${m.unit}` : m.label}</span>
      </div>

      <div className="chart">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${m.label} by session`} onMouseMove={onMove} onMouseLeave={() => setHoverDate(null)}>
          <g className="grid axis">
            {model.ticks.map((v) => (
              <g key={v}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
                <text x={L - 8} y={y(v) + 4} textAnchor="end">{ft(v)}</text>
              </g>
            ))}
          </g>
          <g className="axis">
            {xTicks.map((d) => <text key={d} x={x(d)} y={H - 10} textAnchor="middle">{lab(d)}</text>)}
          </g>

          {series.map((s) => {
            const pts = s.points;
            const band = pts.every((p) => p.lo !== undefined && p.hi !== undefined) && pts.length > 1;
            return (
              <g key={s.id}>
                {band && (
                  <path d={`M${pts.map((p) => `${x(p.date)},${y(p.hi!)}`).join("L")}L${[...pts].reverse().map((p) => `${x(p.date)},${y(p.lo!)}`).join("L")}Z`} fill={s.color} fillOpacity={0.12} />
                )}
                {!band && pts.length === 1 && pts[0].lo !== undefined && (
                  <line x1={x(pts[0].date)} x2={x(pts[0].date)} y1={y(pts[0].lo!)} y2={y(pts[0].hi!)} stroke={s.color} strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round" />
                )}
                {pts.length > 1 && <polyline points={pts.map((p) => `${x(p.date)},${y(p.value)}`).join(" ")} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
                {pts.map((p) => (
                  <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={hoverDate === p.date ? 6 : 4.5} fill={s.color} stroke="var(--panel)" strokeWidth={2} />
                ))}
                {direct && (
                  <text x={x(pts[pts.length - 1].date) + 12} y={y(pts[pts.length - 1].value) + 4} style={{ fill: "var(--text)", fontSize: 12.5, fontWeight: 600 }}>{s.label}</text>
                )}
              </g>
            );
          })}
          {hoverDate && <line x1={x(hoverDate)} x2={x(hoverDate)} y1={T} y2={H - B} stroke="var(--line-2)" strokeWidth={1} />}
        </svg>
        {hoverDate && hoverRows.length > 0 && (
          <div className="tip" style={{ left: `${(x(hoverDate) / W) * 100}%`, top: `${(y(Math.max(...hoverRows.map((r) => r.p!.value))) / H) * 100}%` }}>
            <b>{lab(hoverDate)}</b>
            {hoverRows.map(({ s, p }) => (
              <div key={s.id}><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i className="dot" style={{ background: s.color, width: 7, height: 7 }} />{s.label}</span><span>{f(p!.value)}{m.unit === "%" ? "%" : ""}</span></div>
            ))}
          </div>
        )}
      </div>

      {series.length > 1 && (
        <div className="legend-row">
          {series.map((s) => <span key={s.id}><i className="dot" style={{ background: s.color }} />{s.label}</span>)}
        </div>
      )}
      {model.dates.length === 1 && <p className="sub" style={{ marginTop: 12, fontSize: 13.5 }}>Only one session logged so far. Lines appear once there are two.</p>}
    </div>
  );
}

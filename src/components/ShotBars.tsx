/** Carry for every shot in order, so fatigue, streaks and misses are visible at a glance. */
export default function ShotBars({ carries, color, median }: { carries: number[]; color: string; median: number }) {
  const W = 760, H = 220, L = 44, B = 26, T = 18, R = 76;
  const max = Math.ceil(Math.max(...carries) / 25) * 25 + 25;
  const plotW = W - L - R, plotH = H - T - B;
  const slot = plotW / carries.length;
  const bw = Math.max(4, Math.min(14, slot * 0.5));
  const y = (v: number) => T + plotH - (v / max) * plotH;
  const grid = [0, max / 4, max / 2, (3 * max) / 4, max].map((v) => Math.round(v));
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Carry distance for each shot">
        <g className="grid axis">
          {grid.map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
              <text x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text>
            </g>
          ))}
        </g>
        {carries.map((c, i) => {
          const miss = c < median * 0.8;
          const cx = L + slot * i + slot / 2;
          const top = y(c);
          const h = T + plotH - top;
          const r = Math.min(4, bw / 2);
          return (
            <g key={i}>
              <path d={`M${cx - bw / 2},${T + plotH} V${top + r} a${r},${r} 0 0 1 ${r},-${r} h${bw - 2 * r} a${r},${r} 0 0 1 ${r},${r} V${T + plotH} Z`} fill={miss ? "var(--bad)" : color} fillOpacity={miss ? 0.95 : 0.8} aria-label={`Shot ${i + 1}: ${c} yards`}><title>{`Shot ${i + 1}: ${c.toFixed(1)} yds${miss ? " (under 80% of median)" : ""}`}</title></path>
              {miss && h > 0 && <text x={cx} y={top - 5} textAnchor="middle" style={{ fill: "var(--bad)", fontSize: 11.5, fontWeight: 600 }}>{c.toFixed(0)}</text>}
              {(i === 0 || (i + 1) % 5 === 0) && <text x={cx} y={H - 6} textAnchor="middle" className="axis" style={{ fill: "var(--faint)", fontSize: 11.5 }}>{i + 1}</text>}
            </g>
          );
        })}
        <line x1={L} x2={W - R} y1={y(median)} y2={y(median)} stroke="var(--chalk)" strokeWidth={1.5} strokeDasharray="5 4" />
        <text x={W - R + 8} y={y(median) + 4} style={{ fill: "var(--chalk)", fontSize: 12 }}>median {median.toFixed(0)}</text>
      </svg>
    </div>
  );
}

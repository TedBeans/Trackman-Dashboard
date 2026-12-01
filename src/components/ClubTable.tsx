import Link from "next/link";
import { fmt, signed } from "@/lib/format";
import type { ClubStats } from "@/lib/stats";
import type { ClubMeta } from "@/lib/data";

type Row = { meta: ClubMeta; s: ClubStats; prev: ClubStats | null };

function D({ cur, prev, d = 1, lowerIsBetter, unit = "" }: { cur: number | null; prev: number | null | undefined; d?: number; lowerIsBetter?: boolean; unit?: string }) {
  if (cur === null || prev === null || prev === undefined || Number.isNaN(cur) || Number.isNaN(prev)) return null;
  const diff = cur - prev;
  if (Math.abs(diff) < 0.05 * 10 ** -(d - 1)) return <span className="delta">no change</span>;
  const good = lowerIsBetter === undefined ? null : lowerIsBetter ? diff < 0 : diff > 0;
  return <span className={`delta ${good === null ? "" : good ? "good" : "bad"}`}>{diff > 0 ? "▲" : "▼"} {signed(diff, d).replace(/^[+−]/, "")}{unit} vs last</span>;
}

export default function ClubTable({ rows }: { rows: Row[] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Club</th><th>Shots</th><th>Carry</th><th>Total</th><th>Spread (SD)</th><th>Hit</th><th>From target</th><th>Spin</th><th>Launch</th><th>Smash</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ meta, s, prev }) => (
            <tr key={meta.id}>
              <td>
                <Link href={`/clubs/${meta.slug}`} className="club-cell">
                  <span className="dot" style={{ background: meta.color }} aria-hidden />
                  {meta.label}
                </Link>
              </td>
              <td className="num-muted">{s.n}</td>
              <td>{fmt(s.carry)}<D cur={s.carry} prev={prev?.carry} /></td>
              <td>{fmt(s.total)}<D cur={s.total} prev={prev?.total} /></td>
              <td>{fmt(s.carrySd)}<D cur={s.carrySd} prev={prev?.carrySd} lowerIsBetter /></td>
              <td>{s.hitPct === null ? "—" : `${s.hitPct}%`}<D cur={s.hitPct} prev={prev?.hitPct} d={0} unit="%" lowerIsBetter={false} /></td>
              <td>{fmt(s.fromTarget)}{s.target ? <span className="delta">of {s.target} yds</span> : null}</td>
              <td>{fmt(s.spin, 0)}<D cur={s.spin} prev={prev?.spin} d={0} /></td>
              <td>{fmt(s.launch)}°</td>
              <td>{fmt(s.smash, 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

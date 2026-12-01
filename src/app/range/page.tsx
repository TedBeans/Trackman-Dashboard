import RangeMap, { type RangeClub } from "@/components/RangeMap";
import { getData, mapShots } from "@/lib/data";
import { clubStats, latestDate } from "@/lib/stats";
import { longDate } from "@/lib/format";

export default function RangePage() {
  const { clubs } = getData();
  const date = latestDate();
  const list: RangeClub[] = clubs.flatMap((c) => {
    const ms = mapShots(date, c.id).filter((m) => m.sideCarry !== null && m.sideTotal !== null);
    const st = clubStats(date, c.id);
    if (ms.length < 3 || !st) return [];
    return [{
      id: c.id, slug: c.slug, label: c.label, short: c.short, color: c.color,
      target: st.target, hitPct: st.hitPct, fromTarget: st.fromTarget,
      carry: ms.map((m) => ({ d: m.carry, s: m.sideCarry! })),
      total: ms.map((m) => ({ d: m.total, s: m.sideTotal! })),
    }];
  });
  return (
    <div className="stack">
      <header className="page-head" style={{ marginBottom: 20 }}>
        <h1>The whole bag on one range</h1>
        <p className="sub">{longDate(date)}. Each club is its average and its spread, so gaps and overlaps show at a glance. Pick a club for its numbers.</p>
      </header>
      {list.length ? <RangeMap clubs={list} /> : <div className="empty">No side-to-side data yet. Add rows to <code>data/dispersion.csv</code>.</div>}
    </div>
  );
}

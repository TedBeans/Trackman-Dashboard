import { getData } from "./data";
import { clubStats, goodFlags } from "./stats";

/** Rows for the bag ladder on one day. */
export function ladderRows(date: string) {
  const { clubs, shots } = getData();
  return clubs.flatMap((c) => {
    const s = clubStats(date, c.id);
    if (!s) return [];
    const mine = shots.filter((x) => x.date === date && x.club === c.id);
    return [{ id: c.id, label: c.label, color: c.color, good: goodFlags(mine), carries: mine.map((x) => x.carry), totals: mine.map((x) => x.total), target: s.target, hitPct: s.hitPct, fromTarget: s.fromTarget }];
  });
}

/** Whole-bag rows: every day pooled. Good shots are flagged day by day, then combined. */
export function bagRows() {
  const { clubs, shots, dates } = getData();
  return clubs.flatMap((c) => {
    const days = dates.filter((d) => shots.some((x) => x.date === d && x.club === c.id));
    if (!days.length) return [];
    const mine = days.flatMap((d) => shots.filter((x) => x.date === d && x.club === c.id));
    const good = days.flatMap((d) => goodFlags(shots.filter((x) => x.date === d && x.club === c.id)));
    const s = clubStats(days[days.length - 1], c.id)!;
    return [{ id: c.id, slug: c.slug, label: c.label, color: c.color, good, carries: mine.map((x) => x.carry), totals: mine.map((x) => x.total), target: s.target, hitPct: s.hitPct, fromTarget: s.fromTarget }];
  });
}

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

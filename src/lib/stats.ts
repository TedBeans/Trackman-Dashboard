import { getData, type Shot, type Summary } from "./data";

export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
export const sd = (a: number[]) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length);
};
export const quantile = (a: number[], q: number) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
};
const vals = (shots: Shot[], f: (s: Shot) => number | null) => shots.map(f).filter((v): v is number => v !== null && !Number.isNaN(v));

export type ClubStats = {
  date: string;
  club: string;
  n: number;
  carry: number;
  carryMin: number;
  carryMax: number;
  carryQ1: number;
  carryQ3: number;
  carryMedian: number;
  carrySd: number;
  total: number;
  clubSpeed: number;
  ballSpeed: number;
  smash: number;
  launch: number;
  spin: number;
  apex: number;
  attack: number;
  target: number | null;
  hitPct: number | null;
  fromTarget: number | null;
  mishits: Shot[];
};

export function clubStats(date: string, club: string): ClubStats | null {
  const { shots, summaries } = getData();
  const rows = shots.filter((s) => s.date === date && s.club === club);
  if (!rows.length) return null;
  const carries = rows.map((r) => r.carry);
  const median = quantile(carries, 0.5);
  const both = rows.filter((r) => r.clubSpeed !== null && r.ballSpeed !== null);
  const sm: Summary | undefined = summaries.find((s) => s.date === date && s.club === club);
  return {
    date,
    club,
    n: rows.length,
    carry: mean(carries),
    carryMin: Math.min(...carries),
    carryMax: Math.max(...carries),
    carryQ1: quantile(carries, 0.25),
    carryQ3: quantile(carries, 0.75),
    carryMedian: median,
    carrySd: sd(carries),
    total: mean(rows.map((r) => r.total)),
    clubSpeed: mean(vals(rows, (r) => r.clubSpeed)),
    ballSpeed: mean(vals(rows, (r) => r.ballSpeed)),
    smash: both.length ? mean(both.map((r) => r.ballSpeed! / r.clubSpeed!)) : NaN,
    launch: mean(vals(rows, (r) => r.launch)),
    spin: mean(vals(rows, (r) => r.spin)),
    apex: mean(vals(rows, (r) => r.apex)),
    attack: mean(vals(rows, (r) => r.attack)),
    target: sm?.target ?? null,
    hitPct: sm?.hitPct ?? null,
    fromTarget: sm?.fromTarget ?? null,
    // A "miss" is a shot that carried less than 80% of the club's median carry.
    mishits: rows.filter((r) => r.carry < median * 0.8),
  };
}

export function sessionStats(date: string): ClubStats[] {
  const { clubs } = getData();
  return clubs.map((c) => clubStats(date, c.id)).filter((s): s is ClubStats => s !== null);
}

export function previousDate(date: string, club?: string): string | null {
  const { dates, shots } = getData();
  const earlier = dates.filter((d) => d < date && (!club || shots.some((s) => s.date === d && s.club === club)));
  return earlier.length ? earlier[earlier.length - 1] : null;
}

export function latestDate() {
  const { dates } = getData();
  return dates[dates.length - 1];
}

/** Value of a named metric for a club in a session (used by goals and the trend chart). */
export type MetricKey = "carry" | "total" | "carry_sd" | "spin" | "smash" | "hit_pct" | "from_target" | "launch" | "ball_speed" | "club_speed";

export const METRICS: Record<MetricKey, { label: string; unit: string; digits: number; pick: (s: ClubStats) => number }> = {
  carry: { label: "Carry", unit: "yds", digits: 1, pick: (s) => s.carry },
  total: { label: "Total", unit: "yds", digits: 1, pick: (s) => s.total },
  carry_sd: { label: "Carry spread (SD)", unit: "yds", digits: 1, pick: (s) => s.carrySd },
  hit_pct: { label: "Hit %", unit: "%", digits: 0, pick: (s) => s.hitPct ?? NaN },
  from_target: { label: "From target", unit: "yds", digits: 1, pick: (s) => s.fromTarget ?? NaN },
  spin: { label: "Spin", unit: "rpm", digits: 0, pick: (s) => s.spin },
  smash: { label: "Smash factor", unit: "", digits: 2, pick: (s) => s.smash },
  launch: { label: "Launch", unit: "°", digits: 1, pick: (s) => s.launch },
  ball_speed: { label: "Ball speed", unit: "mph", digits: 1, pick: (s) => s.ballSpeed },
  club_speed: { label: "Club speed", unit: "mph", digits: 1, pick: (s) => s.clubSpeed },
};

export function history(club: string, metric: MetricKey) {
  const { dates } = getData();
  return dates
    .map((d) => {
      const s = clubStats(d, club);
      return s ? { date: d, value: METRICS[metric].pick(s), stats: s } : null;
    })
    .filter((x): x is { date: string; value: number; stats: ClubStats } => x !== null && !Number.isNaN(x.value));
}

export function goalProgress() {
  const { goals, dates } = getData();
  const latest = dates[dates.length - 1];
  return goals.map((g) => {
    const s = clubStats(latest, g.club);
    const key = g.metric as MetricKey;
    const current = s ? METRICS[key]?.pick(s) : NaN;
    const first = history(g.club, key)[0]?.value ?? NaN;
    const met = !Number.isNaN(current) && (g.direction === "up" ? current >= g.target : current <= g.target);
    // 0..1 progress from first logged value toward the target
    let pct = NaN;
    if (!Number.isNaN(current) && !Number.isNaN(first) && first !== g.target) pct = Math.max(0, Math.min(1, (current - first) / (g.target - first)));
    // Already past the target on day one: the bar is all or nothing.
    if (!Number.isNaN(first) && (g.direction === "up" ? first >= g.target : first <= g.target)) pct = met ? 1 : 0;
    if (met) pct = 1;
    return { goal: g, current, first, met, pct };
  });
}

/**
 * Flags the "good" shots in a set of shots for one club: carry, spin and roll-out
 * (total minus carry) must all sit near that club's own median. Self-calibrating,
 * so no hand-set targets. Fewer than 5 shots: everything counts.
 */
export const GOOD = { carryPct: 0.08, spinPct: 0.25, rollMin: 8, rollPct: 0.6 };
export function goodFlags(rows: Shot[]): boolean[] {
  if (rows.length < 5) return rows.map(() => true);
  const med = (a: number[]) => quantile(a, 0.5);
  const mc = med(rows.map((r) => r.carry));
  const spins = rows.map((r) => r.spin).filter((v): v is number => v !== null);
  const ms = spins.length >= 3 ? med(spins) : null;
  const rolls = rows.map((r) => r.total - r.carry);
  const mr = med(rolls);
  return rows.map((r, i) => {
    if (Math.abs(r.carry - mc) > mc * GOOD.carryPct) return false;
    if (ms !== null && r.spin !== null && Math.abs(r.spin - ms) > ms * GOOD.spinPct) return false;
    if (Math.abs(rolls[i] - mr) > Math.max(GOOD.rollMin, Math.abs(mr) * GOOD.rollPct)) return false;
    return true;
  });
}
export type GoodDetail = {
  good: boolean;
  reasons: string[];
};
export type GoodDay = {
  few: boolean; // under 5 shots: everything counts
  medCarry: number; carryTol: number;
  medSpin: number | null; spinTol: number | null;
  medRoll: number; rollTol: number;
  shots: GoodDetail[];
};
/** Same rule as goodFlags, with the numbers and the reason behind each call. */
export function goodDetail(rows: Shot[]): GoodDay {
  const med = (a: number[]) => quantile(a, 0.5);
  if (!rows.length) return { few: true, medCarry: 0, carryTol: 0, medSpin: null, spinTol: null, medRoll: 0, rollTol: 0, shots: [] };
  const mc = med(rows.map((r) => r.carry));
  const spins = rows.map((r) => r.spin).filter((v): v is number => v !== null);
  const ms = spins.length >= 3 ? med(spins) : null;
  const rolls = rows.map((r) => r.total - r.carry);
  const mr = med(rolls);
  const carryTol = mc * GOOD.carryPct;
  const spinTol = ms !== null ? ms * GOOD.spinPct : null;
  const rollTol = Math.max(GOOD.rollMin, Math.abs(mr) * GOOD.rollPct);
  const few = rows.length < 5;
  const shots = rows.map((r, i): GoodDetail => {
    if (few) return { good: true, reasons: [] };
    const reasons: string[] = [];
    const dc = r.carry - mc;
    if (Math.abs(dc) > carryTol) reasons.push(`Carry ${Math.abs(Math.round(dc))} yds ${dc < 0 ? "short" : "long"} of the ${Math.round(mc)} median`);
    if (ms !== null && spinTol !== null && r.spin !== null && Math.abs(r.spin - ms) > spinTol) {
      const ds = r.spin - ms;
      reasons.push(`Spin ${Math.abs(Math.round(ds)).toLocaleString("en-US")} rpm ${ds < 0 ? "low" : "high"} vs the ${Math.round(ms).toLocaleString("en-US")} median`);
    }
    const dr = rolls[i] - mr;
    if (Math.abs(dr) > rollTol) reasons.push(`Roll-out ${Math.abs(Math.round(dr))} yds ${dr < 0 ? "less" : "more"} than the ${Math.round(mr)} median`);
    return { good: reasons.length === 0, reasons };
  });
  return { few, medCarry: mc, carryTol, medSpin: ms, spinTol, medRoll: mr, rollTol, shots };
}

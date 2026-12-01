import { getData } from "./data";
import { clubStats, latestDate, previousDate, type ClubStats } from "./stats";

export type Drill = {
  club: string;
  label: string;
  kind: "target" | "strike" | "spread" | "gap";
  title: string;
  why: string;
  steps: string[];
  measure: string;
};

export type PlanBlock = { minutes: number; title: string; detail: string; club?: string };

const f0 = (n: number) => Math.round(n).toString();
const f1 = (n: number) => n.toFixed(1);

/** How much a club needs work, 0..1. Mixes miss rate, distance error and mishit share. */
function need(s: ClubStats) {
  const missRate = s.hitPct === null ? 0.5 : 1 - s.hitPct / 100;
  const relMiss = s.fromTarget !== null && s.target ? Math.min(1, (s.fromTarget / s.target) * 5) : 0.5;
  const mishit = Math.min(1, (s.mishits.length / s.n) * 3);
  return missRate * 0.5 + relMiss * 0.3 + mishit * 0.2;
}

export function drillPlan() {
  const { clubs } = getData();
  const date = latestDate();
  const stats = clubs.map((c) => clubStats(date, c.id)).filter((s): s is ClubStats => s !== null);
  const label = (id: string) => clubs.find((c) => c.id === id)!.label;

  const ranked = [...stats].sort((a, b) => need(b) - need(a));
  const focus = ranked.slice(0, 3);

  const drills: Drill[] = focus.map((s) => {
    const prev = previousDate(date, s.club);
    const mishitShare = s.mishits.length / s.n;
    const name = label(s.club);
    const target = s.target ? `${f0(s.target)} yds` : "your target";

    if (mishitShare >= 0.1) {
      return {
        club: s.club,
        label: name,
        kind: "strike",
        title: `${name}: strike pattern`,
        why: `${s.mishits.length} of ${s.n} shots carried under 80% of your median (${f0(s.carryMedian)} yds), with a low of ${f0(s.carryMin)}. Contact is costing more than aim.`,
        steps: [
          "Draw a line on the mat and place the ball on it. Hit 10 shots trying to brush the line just ahead of the ball.",
          "Put a tee or towel 2 inches behind the ball. Hit 10 without touching it.",
          "Hit 10 normal shots. Count how many carry within 10 yds of your median.",
        ],
        measure: `Goal: at most 1 shot in 10 under ${f0(s.carryMedian * 0.8)} yds of carry.`,
      };
    }
    if (s.carryMax - s.carryMin > 40 && s.club === "Driver") {
      return {
        club: s.club,
        label: name,
        kind: "spread",
        title: `${name}: tighten the window`,
        why: `Carry ranged ${f0(s.carryMin)}–${f0(s.carryMax)} yds (SD ${f1(s.carrySd)}). Speed is good; the spread is what costs fairways.`,
        steps: [
          "Hit 5 shots at 80% effort. Note the carry and the strike.",
          "Hit 5 at 90%, then 5 at full effort. Keep the same tempo each time.",
          "Pick the effort level with the smallest carry spread and play that one on the course.",
        ],
        measure: `Goal: carry SD under ${f1(Math.max(6, s.carrySd * 0.7))} yds across 10 shots.`,
      };
    }
    return {
      club: s.club,
      label: name,
      kind: "target",
      title: `${name}: ${target} ladder`,
      why: `Hit ${s.hitPct ?? "—"}% of shots at the target and averaged ${s.fromTarget !== null ? f1(s.fromTarget) : "—"} yds from it${prev ? "" : " (first session, so this is the baseline)"}.`,
      steps: [
        `Set the target to ${target}. Hit 5 shots and write down the average distance from target.`,
        `Move the target 10 yds short and hit 5 more, then 10 yds long and hit 5 more, without changing clubs.`,
        `Back at ${target}, hit 5 for score. Beat the first set.`,
      ],
      measure: `Goal: average under ${f1(Math.max(4, (s.fromTarget ?? 10) * 0.75))} yds from target.`,
    };
  });

  // Gap check: biggest hole in the carry ladder between neighbouring non-driver clubs.
  const ordered = stats.filter((s) => s.club !== "Driver");
  let widest: { a: ClubStats; b: ClubStats; gap: number } | null = null;
  for (let i = 0; i < ordered.length - 1; i++) {
    const gap = ordered[i].carryMedian - ordered[i + 1].carryMedian;
    if (!widest || gap > widest.gap) widest = { a: ordered[i], b: ordered[i + 1], gap };
  }
  if (widest && widest.gap > 30) {
    drills.push({
      club: widest.b.club,
      label: label(widest.b.club),
      kind: "gap",
      title: `Fill the gap: ${label(widest.a.club)} to ${label(widest.b.club)}`,
      why: `Median carry drops ${f0(widest.gap)} yds from ${label(widest.a.club)} (${f0(widest.a.carryMedian)}) to ${label(widest.b.club)} (${f0(widest.b.carryMedian)}). Nothing in the logged bag covers that range.`,
      steps: [
        "Hit 8i, 9i and PW (or the clubs you carry in that range) 5 times each so they show up in the data.",
        `Look for carries between ${f0(widest.b.carryMedian)} and ${f0(widest.a.carryMedian)} yds.`,
        "Or hit the shorter club with a full swing and the longer club with a controlled three-quarter swing, and compare spread.",
      ],
      measure: "Goal: a club for every 10–15 yds between those two numbers.",
    });
  }

  // 90-minute plan: warm-up 10, focus blocks 50, on-course feel 20, driver 10.
  const weights = focus.map((s) => need(s));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => (w / total) * 50);
  const mins = raw.map((r) => Math.max(10, Math.round(r / 5) * 5));
  mins[mins.length - 1] += 50 - mins.reduce((a, b) => a + b, 0);

  const plan: PlanBlock[] = [
    { minutes: 10, title: "Warm-up", detail: "58° and 52° half swings, then work up to 7i. Easy tempo, no scoring." },
    ...focus.map((s, i) => ({
      minutes: mins[i],
      title: drills[i].title,
      detail: drills[i].steps[0],
      club: s.club,
    })),
    { minutes: 20, title: "Play 9 holes on the sim", detail: "Use the clubs you worked on. Log fairways, greens and the clubs that cost you." },
    { minutes: 10, title: "Driver", detail: "5 shots at 90%, 5 at full effort. Keep the tempo the same." },
  ];

  return { date, plan, drills, ranked: ranked.map((s) => ({ club: s.club, label: label(s.club), need: need(s) })) };
}

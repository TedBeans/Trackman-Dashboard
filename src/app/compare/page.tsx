import ComparePanel, { type Entry } from "@/components/ComparePanel";
import { getData } from "@/lib/data";
import { sessionStats } from "@/lib/stats";

export default function ComparePage() {
  const { clubs, shots, dates } = getData();
  const entries: Entry[] = dates.flatMap((date) =>
    sessionStats(date).map((s) => {
      const meta = clubs.find((c) => c.id === s.club)!;
      return {
        date, club: s.club, label: meta.label, color: meta.color,
        carries: shots.filter((x) => x.date === date && x.club === s.club).map((x) => x.carry),
        m: { carry: s.carry, total: s.total, sd: s.carrySd, hit: s.hitPct, from: s.fromTarget, spin: s.spin, launch: s.launch, smash: s.smash, ball: s.ballSpeed, clubSpeed: s.clubSpeed, apex: s.apex },
      };
    }),
  );
  return (
    <div className="stack">
      <header className="page-head">
        <h1>Compare</h1>
        <p className="sub">Set two clubs side by side for one session, or the same club across two days.</p>
      </header>
      <ComparePanel entries={entries} />
    </div>
  );
}

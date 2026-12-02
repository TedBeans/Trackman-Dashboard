import Link from "next/link";
import BagLadder from "./BagLadder";
import ClubTable from "./ClubTable";
import TrendPanel from "./TrendPanel";
import { getData } from "@/lib/data";
import { clubStats, goodFlags, previousDate, sessionStats } from "@/lib/stats";
import { buildMetrics } from "@/lib/trend";
import { fmt, longDate } from "@/lib/format";

export default function SessionView({ date }: { date: string }) {
  const { clubs, shots, sessions, dates } = getData();
  const info = sessions[date] ?? {};
  const stats = sessionStats(date);
  const nShots = shots.filter((s) => s.date === date).length;
  const prevDate = previousDate(date);

  const rows = stats.map((s) => {
    const meta = clubs.find((c) => c.id === s.club)!;
    const p = previousDate(date, s.club);
    return { meta, s, prev: p ? clubStats(p, s.club) : null };
  });

  const ladder = rows.map(({ meta, s }) => {
    const mine = shots.filter((x) => x.date === date && x.club === s.club);
    return {
      id: meta.id, label: meta.label, color: meta.color,
      good: goodFlags(mine), carries: mine.map((x) => x.carry), totals: mine.map((x) => x.total),
      target: s.target, hitPct: s.hitPct, fromTarget: s.fromTarget,
    };
  });

  // ---- what stood out ----
  const notes: { head: string; body?: string }[] = [];
  const withHit = stats.filter((s) => s.hitPct !== null);
  const lab = (id: string) => clubs.find((c) => c.id === id)!.label;
  if (withHit.length) {
    const best = [...withHit].sort((a, b) => b.hitPct! - a.hitPct!)[0];
    const worst = [...withHit].sort((a, b) => a.hitPct! - b.hitPct!)[0];
    notes.push({ head: `${lab(best.club)} was most accurate: ${best.hitPct}% of shots hit the target.`, body: best.fromTarget !== null ? `Average ${fmt(best.fromTarget)} yds from target.` : undefined });
    if (worst.club !== best.club) notes.push({ head: `${lab(worst.club)} was least accurate: ${worst.hitPct}% hit.`, body: worst.fromTarget !== null ? `Average ${fmt(worst.fromTarget)} yds from a ${worst.target}-yd target.` : undefined });
  }
  const shorts = stats.filter((s) => s.mishits.length);
  if (shorts.length) {
    notes.push({
      head: `Short shots (carry under 80% of that club's median): ${shorts.map((s) => `${lab(s.club)} ${s.mishits.length} of ${s.n}`).join(", ")}.`,
      body: "These pull the averages down. See each club page for the shot-by-shot view.",
    });
  }
  const ord = stats.filter((s) => s.club !== "Driver");
  let wide: [string, string, number] | null = null;
  for (let i = 0; i < ord.length - 1; i++) {
    const g = ord[i].carryMedian - ord[i + 1].carryMedian;
    if (!wide || g > wide[2]) wide = [ord[i].club, ord[i + 1].club, g];
  }
  if (wide && wide[2] > 30) notes.push({ head: `Widest gap in the bag: ${lab(wide[0])} to ${lab(wide[1])}, ${fmt(wide[2], 0)} yds of median carry.`, body: "No club logged in between." });
  if (prevDate) {
    const moves = stats
      .map((s) => ({ s, p: clubStats(prevDate, s.club) }))
      .filter((x) => x.p && x.s.hitPct !== null && x.p.hitPct !== null)
      .map((x) => ({ club: x.s.club, d: x.s.hitPct! - x.p!.hitPct! }))
      .sort((a, b) => b.d - a.d);
    if (moves.length) notes.push({ head: `Biggest hit-rate change since ${longDate(prevDate)}: ${lab(moves[0].club)}, ${moves[0].d >= 0 ? "up" : "down"} ${Math.abs(moves[0].d)} points.` });
  }

  const ids = clubs.map((c) => c.id);
  const metrics = buildMetrics(ids, ["hit_pct", "from_target", "carry", "carry_sd", "spin"]);

  return (
    <div className="stack">
      <header className="page-head">
        <h1>{longDate(date)}</h1>
        <p className="sub">
          <b>{info.title ?? "Practice session"}</b>
          {info.location ? ` at ${info.location}` : ""}. {nShots} shots across {stats.length} clubs.
          {info.focus ? ` Focus: ${info.focus}.` : ""}
        </p>
        {dates.length > 1 && (
          <div className="chips" style={{ marginTop: 8 }}>
            {[...dates].reverse().map((d) => (
              <Link key={d} className="chip" href={`/session/${d}`} {...(d === date ? { "aria-current": "page" as const } : {})}>
                {new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </Link>
            ))}
          </div>
        )}
      </header>

      <section className="panel">
        <div className="panel-head">
          <h2>Your bag, by distance</h2>
          <p className="sub">Longest club on top. Averages use only your good shots: carry, spin and roll-out all close to that club's norm. Faded dots were left out.</p>
        </div>
        <BagLadder rows={ladder} />
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Club by club</h2>
          <p className="sub">{prevDate ? `Changes compare with each club's previous session.` : "First session, so there is nothing to compare with yet."}</p>
        </div>
        <ClubTable rows={rows} />
      </section>

      <div className="grid-2">
        <section className="panel">
          <h2 style={{ marginBottom: 14 }}>What stood out</h2>
          <ul className="notes">
            {notes.map((n, i) => (
              <li key={i}><div>{n.head}{n.body ? <> <span>{n.body}</span></> : null}</div></li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <h2 style={{ marginBottom: 14 }}>Across sessions</h2>
          <TrendPanel metrics={metrics} initial="hit_pct" />
        </section>
      </div>
    </div>
  );
}

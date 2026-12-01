import Link from "next/link";
import DispersionMap from "@/components/DispersionMap";
import { getData, mapShots } from "@/lib/data";
import { longDate } from "@/lib/format";
import { clubStats } from "@/lib/stats";

export default function DispersionPage() {
  const { clubs, dates, sides } = getData();
  const days = [...dates].reverse();

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Dispersion</h1>
        <p className="sub">Every shot as it finished: distance across, left and right miss up and down. Hover a dot for the numbers, switch between carry and total.</p>
      </header>

      {sides.length === 0 && (
        <div className="empty">
          No side-to-side data yet. Add rows to <code>data/dispersion.csv</code> (date, club, shot, side_carry_yds, side_total_yds) and the maps appear here.
        </div>
      )}

      {days.map((date) => (
        <div className="stack" key={date}>
          <div className="panel-head" style={{ marginBottom: 0 }}>
            <h2>{longDate(date)}</h2>
            <Link className="sub" href={`/session/${date}`} style={{ textDecoration: "underline" }}>Open session</Link>
          </div>
          {clubs.map((c) => {
            const shots = mapShots(date, c.id);
            if (!shots.some((s) => s.sideCarry !== null)) return null;
            const st = clubStats(date, c.id);
            return (
              <section className="panel" key={c.id}>
                <div className="panel-head" style={{ marginBottom: 4 }}>
                  <h2><span className="dot" style={{ background: c.color, display: "inline-block", marginRight: 10 }} /><Link href={`/clubs/${c.slug}`}>{c.label}</Link></h2>
                  <p className="sub">{shots.length} shots</p>
                </div>
                <DispersionMap shots={shots} color={c.color} label={c.label} target={st?.target ?? null} />
              </section>
            );
          })}
        </div>
      ))}
    </div>
  );
}

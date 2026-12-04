import rounds from "../../../data/rounds.json";
import hcp from "../../../data/handicaps.json";
import { longDate } from "@/lib/format";

type Hole = { hole: number; par: number; hcp: number; score: number };
const toPar = (n: number) => (n === 0 ? "E" : n > 0 ? `+${n}` : `${n}`);
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

function cell(h: Hole) {
  const d = h.score - h.par;
  const style: React.CSSProperties = { fontWeight: 600 };
  if (d < 0) style.color = "var(--good)";
  else if (d >= 2) style.color = "var(--bad)";
  else if (d === 1) style.color = "var(--text)";
  else style.color = "var(--muted)";
  return style;
}

export default function RoundsPage() {
  const list = [...rounds].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="stack">
      <header className="page-head" style={{ marginBottom: 20 }}>
        <h1>Rounds</h1>
        <p className="sub">Simulator rounds from the TrackMan app. Add each one to <code>data/rounds.json</code>.</p>
      </header>
      <section className="panel">
        <div className="panel-head">
          <h2>Handicaps</h2>
          <p className="sub">As of {longDate(hcp.asOf)}</p>
        </div>
        <div className="tiles" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
          <div className="tile"><div className="v">{hcp.ghin.index}</div><div className="l">Official (GHIN)</div><div className="l" style={{ fontSize: 12 }}>Low index {hcp.ghin.low}</div></div>
          <div className="tile"><div className="v">{hcp.eighteenBirdies.index}</div><div className="l">18Birdies</div><div className="l" style={{ fontSize: 12 }}>{hcp.eighteenBirdies.rounds} rounds, avg {hcp.eighteenBirdies.avgScore}</div></div>
          <div className="tile"><div className="v">{hcp.trackman.index.toFixed(1)}</div><div className="l">TrackMan</div><div className="l" style={{ fontSize: 12, color: "var(--good)" }}>Down {Math.abs(hcp.trackman.change)}</div></div>
        </div>
        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600, marginBottom: 6 }}>
            <span>Goal: GHIN index {hcp.goal.target.toFixed(1)}</span>
            <span>{hcp.ghin.index} now</span>
          </div>
          <div className="bar" aria-hidden><i style={{ width: `${Math.max(2, Math.min(100, ((hcp.goal.start - hcp.ghin.index) / (hcp.goal.start - hcp.goal.target)) * 100))}%` }} /></div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--muted)", marginTop: 6 }}>
            <span>Start {hcp.goal.start}</span>
            <span>{(hcp.ghin.index - hcp.goal.target).toFixed(1)} strokes to go</span>
          </div>
        </div>
        <p className="sub" style={{ fontSize: 12.5, margin: "10px 0 0" }}>GHIN counts only rounds posted March 1 to November 14 in Missouri, so it won&apos;t move until spring. 18Birdies counts every round. TrackMan counts simulator rounds only: {hcp.trackman.avgScore ? `average ${hcp.trackman.avgScore} over your last ${hcp.trackman.rounds}.` : `based on your last ${hcp.trackman.rounds} rounds.`}</p>
      </section>
      {list.map((r) => {
        const holes = r.holes as Hole[];
        const gross = sum(holes.map((h) => h.score));
        const par = sum(holes.map((h) => h.par));
        const front = holes.slice(0, 9), back = holes.slice(9);
        const mix = {
          birdies: holes.filter((h) => h.score - h.par < 0).length,
          pars: holes.filter((h) => h.score === h.par).length,
          bogeys: holes.filter((h) => h.score - h.par === 1).length,
          worse: holes.filter((h) => h.score - h.par >= 2).length,
        };
        const byPar = [3, 4, 5].map((p) => {
          const hs = holes.filter((h) => h.par === p);
          return { p, n: hs.length, over: sum(hs.map((h) => h.score - h.par)) };
        });
        const maxOver = Math.max(1, ...byPar.map((b) => Math.abs(b.over)));
        const worst = [...byPar].sort((a, b) => b.over / b.n - a.over / a.n)[0];
        const s = r.stats;
        const tiles: { l: string; v: string; u?: string; avg: string; extra?: string; better: boolean | null }[] = [
          { l: "Fairways hit", v: `${s.fairways.value}`, u: "%", avg: `${s.fairways.avg}%`, better: s.fairways.value > s.fairways.avg },
          { l: "Average drive", v: s.avgDrive.value.toFixed(1), u: "yds", avg: `${s.avgDrive.avg} yds`, extra: `Longest ${s.longestDrive} yds`, better: s.avgDrive.value > s.avgDrive.avg },
          { l: "Greens in regulation", v: `${s.gir.value}`, u: "%", avg: `${s.gir.avg}%`, better: null },
          { l: "Scrambling", v: `${s.scrambling.value}`, u: "%", avg: `${s.scrambling.avg}%`, better: s.scrambling.value > s.scrambling.avg },
          ...(s.putts && s.puttsPerHole ? [
            { l: "Putts", v: `${s.putts.value}`, avg: `${s.putts.avg}`, better: s.putts.value < s.putts.avg },
            { l: "Putts per hole", v: s.puttsPerHole.value.toFixed(1), avg: `${s.puttsPerHole.avg}`, better: s.puttsPerHole.value < s.puttsPerHole.avg },
          ] : []),
        ];
        return (
          <section className="panel" key={r.id}>
            <div className="panel-head">
              <h2>{r.course}</h2>
              <p className="sub">{longDate(r.date)} · {r.kind}</p>
              {"note" in r && r.note && <p className="sub">{r.note}</p>}
            </div>
            <div className="tiles" style={{ marginBottom: 12 }}>
              <div className="tile"><div className="v">{gross}<small>{toPar(gross - par)}</small></div><div className="l">Gross score</div></div>
              <div className="tile"><div className="v">{sum(front.map((h) => h.score))} / {sum(back.map((h) => h.score))}</div><div className="l">Front / back nine</div></div>
              <div className="tile"><div className="v">{mix.birdies}</div><div className="l">Birdies</div></div>
              <div className="tile"><div className="v">{mix.pars} / {mix.bogeys} / {mix.worse}</div><div className="l">Pars / bogeys / doubles+</div></div>
            </div>
            <div className="tiles">
              {tiles.map((t) => (
                <div className="tile" key={t.l}>
                  <div className="v" style={t.better === null ? undefined : { color: t.better ? "var(--good)" : "var(--bad)" }}>{t.v}{t.u && <small>{t.u}</small>}</div>
                  <div className="l">{t.l}</div>
                  <div className="l" style={{ fontSize: 12 }}>App average {t.avg}</div>
                  {t.extra && <div className="l" style={{ fontSize: 12 }}>{t.extra}</div>}
                </div>
              ))}
            </div>
            <h3 style={{ margin: "22px 0 10px", fontSize: 14, fontWeight: 600 }}>Strokes over par by hole type</h3>
            <div style={{ display: "grid", gap: 10 }}>
              {byPar.map((b) => {
                const w = Math.min(100, (Math.abs(b.over) / maxOver) * 100);
                const bad = b.over > 0;
                return (
                  <div key={b.p} style={{ display: "grid", gridTemplateColumns: "64px 1fr 44px", alignItems: "center", gap: 12 }}>
                    <span style={{ fontWeight: b === worst ? 650 : 500 }}>Par {b.p}s</span>
                    <div className="bar" aria-hidden><i style={{ width: `${Math.max(w, b.over === 0 ? 0 : 3)}%`, background: bad ? "var(--bad)" : "var(--good)" }} /></div>
                    <span style={{ textAlign: "right", fontWeight: 600, color: bad ? "var(--bad)" : b.over < 0 ? "var(--good)" : "var(--muted)" }}>{toPar(b.over)}</span>
                  </div>
                );
              })}
            </div>
            <p className="sub" style={{ fontSize: 12.5, margin: "8px 0 0" }}>Each type is 6 holes.</p>
            <div className="table-wrap" style={{ marginTop: 14 }}>
              <table>
                <thead><tr><th>Hole</th>{holes.map((h) => <th key={h.hole} style={{ textAlign: "center" }}>{h.hole}</th>)}</tr></thead>
                <tbody>
                  <tr><td className="num-muted">Par</td>{holes.map((h) => <td key={h.hole} style={{ textAlign: "center" }} className="num-muted">{h.par}</td>)}</tr>
                  <tr><td className="num-muted">Hdcp</td>{holes.map((h) => <td key={h.hole} style={{ textAlign: "center" }} className="num-muted">{h.hcp}</td>)}</tr>
                  <tr><td>Score</td>{holes.map((h) => <td key={h.hole} style={{ textAlign: "center", ...cell(h) }}>{h.score}</td>)}</tr>
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

import Link from "next/link";
import { allDispersion, getData } from "@/lib/data";
import { dispersionKind, longDate } from "@/lib/format";

export default function DispersionPage() {
  const { clubs } = getData();
  const imgs = allDispersion();
  const byDate = new Map<string, typeof imgs>();
  for (const i of imgs) byDate.set(i.date, [...(byDate.get(i.date) ?? []), i]);

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Dispersion</h1>
        <p className="sub">The dispersion charts from the TrackMan app, saved by day and club.</p>
      </header>

      {imgs.length === 0 && (
        <div className="panel">
          <h2 style={{ marginBottom: 10 }}>Add your first screenshot</h2>
          <p className="sub" style={{ marginBottom: 14 }}>
            Save each screenshot in <code>public/dispersion/YYYY-MM-DD/</code> and name it after the club. Anything after a dash is fine, so you can add several per club: <code>7i-1.png</code>, <code>7i-2.png</code>.
          </p>
          <div className="chips">
            {clubs.map((c) => (
              <span className="chip" key={c.slug}><span className="dot" style={{ background: c.color, display: "inline-block", marginRight: 8 }} />{c.label}: <code>{c.slug}</code></span>
            ))}
          </div>
        </div>
      )}

      {[...byDate.entries()].map(([date, raw]) => {
        const list = [...raw].sort((a, b) => clubs.findIndex((c) => c.slug === a.slug) - clubs.findIndex((c) => c.slug === b.slug) || a.src.localeCompare(b.src));
        return (
        <section className="panel" key={date}>
          <div className="panel-head">
            <h2>{longDate(date)}</h2>
            <Link className="sub" href={`/session/${date}`} style={{ textDecoration: "underline" }}>Open session</Link>
          </div>
          <div className="gallery">
            {list.map((i) => {
              const meta = clubs.find((c) => c.slug === i.slug);
              return (
                <figure className="shot-img" key={i.src}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.src} alt={`${meta?.label ?? i.slug} dispersion by ${dispersionKind(i.src).toLowerCase() || "shot"}, ${date}`} loading="lazy" />
                  <figcaption>
                    <span className="dot" style={{ background: meta?.color ?? "var(--faint)" }} />
                    <span>{meta ? <Link href={`/clubs/${meta.slug}`}>{meta.label}</Link> : i.slug}{dispersionKind(i.src) ? `, ${dispersionKind(i.src).toLowerCase()}` : ""}</span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </section>
        );
      })}
    </div>
  );
}

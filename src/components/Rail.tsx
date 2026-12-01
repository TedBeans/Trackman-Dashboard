"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemePicker from "./ThemePicker";

type Club = { slug: string; short: string; label: string; color: string };

const fmt = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

export default function Rail({ clubs, dates }: { clubs: Club[]; dates: string[] }) {
  const path = usePathname();
  const cur = (href: string, exact = true) => (exact ? path === href : path.startsWith(href)) ? ({ "aria-current": "page" } as const) : {};
  return (
    <aside className="rail">
      <Link href="/" className="brand">
        <span className="brand-mark" aria-hidden />
        Practice log
      </Link>
      <nav className="nav" aria-label="Main">
        <Link href="/" {...(path === "/" || path.startsWith("/session") ? { "aria-current": "page" as const } : {})}>Overview</Link>
        <Link href="/compare" {...cur("/compare")}>Compare</Link>
        <Link href="/dispersion" {...cur("/dispersion")}>Dispersion</Link>
        <Link href="/drills" {...cur("/drills")}>Drills and goals</Link>
        <div className="nav-group">Clubs</div>
        {clubs.map((c) => (
          <Link key={c.slug} href={`/clubs/${c.slug}`} {...cur(`/clubs/${c.slug}`)}>
            <span className="dot" style={{ background: c.color }} aria-hidden />
            {c.label}
          </Link>
        ))}
        <div className="nav-group">Sessions</div>
        {dates.slice(0, 8).map((d) => (
          <Link key={d} href={`/session/${d}`} {...cur(`/session/${d}`)}>{fmt(d)}</Link>
        ))}
      </nav>
      <div className="rail-foot">
        <ThemePicker />
        5 Iron Golf, Clayton
      </div>
    </aside>
  );
}

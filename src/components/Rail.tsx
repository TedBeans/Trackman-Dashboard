"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import ThemePicker from "./ThemePicker";

type Club = { stale?: string | null; slug: string; label: string; color: string; carry: number | null; hit: number | null; off: number | null; offPct: number | null; bars: number[] };

const fmt = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

export default function Rail({ clubs, dates, latest }: { clubs: Club[]; dates: string[]; latest: string }) {
  const path = usePathname();
  // iOS slides fixed bars up the screen while the keyboard is open, so hide the tab bar during edits.
  useEffect(() => {
    const on = (e: Event) => { const t = e.target as HTMLElement | null; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) document.documentElement.classList.add("typing"); };
    const off = () => document.documentElement.classList.remove("typing");
    document.addEventListener("focusin", on); document.addEventListener("focusout", off);
    return () => { document.removeEventListener("focusin", on); document.removeEventListener("focusout", off); };
  }, []);
  const cur = (href: string) => (path === href || path.startsWith(href + "/") ? ({ "aria-current": "page" } as const) : {});
  return (
    <aside className="rail">
      <div className="rail-top">
        <Link href="/" className="brand">{/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" width={26} height={26} alt="" style={{ borderRadius: 7 }} />Practice log</Link>
        <span className="pill">{fmt(latest)}</span>
      </div>
      <nav className="nav" aria-label="Main">
        <Link href="/" {...(path === "/" ? { "aria-current": "page" as const } : {})}>Today</Link>
        <Link href="/range" {...cur("/range")}>Range</Link>
        <Link href="/bag" {...cur("/bag")}>Bag</Link>
        <Link href="/compare" {...cur("/compare")}>Compare</Link>
        <Link href="/rounds" {...cur("/rounds")}>Rounds</Link>
        <Link href="/drills" {...cur("/drills")}>Drills</Link>
      </nav>
      <div className="club-head" aria-hidden><span /><span>Club</span><span>Shots</span><span>Off target</span></div>
      <div className="club-list">
        {clubs.map((c) => {
          const mx = Math.max(...c.bars, 1);
          const tone = c.offPct === null ? "" : c.offPct <= 0.08 ? "good" : c.offPct >= 0.13 ? "bad" : "";
          return (
            <Link key={c.slug} href={`/clubs/${c.slug}`} className="club-row" {...cur(`/clubs/${c.slug}`)}>
              <span className="dot" style={{ background: c.color }} aria-hidden />
              <div>
                <b>{c.label}</b>
                <small>{c.carry === null ? "no data" : `${c.carry.toFixed(0)} yds${c.hit !== null ? ` · hit ${c.hit}%` : ""}${c.stale ? ` · ${c.stale}` : ""}`}</small>
              </div>
              <svg width="49" height="24" aria-hidden>
                {c.bars.map((v, k) => <rect key={k} x={k * 7} y={24 - (24 * v) / mx} width="4" height={(24 * v) / mx} rx="1" fill={c.color} fillOpacity=".85" />)}
              </svg>
              <span className={`off ${tone}`}>{c.off === null ? "" : c.off.toFixed(1)}</span>
            </Link>
          );
        })}
      </div>
      <Link href="/drills" className="rail-plan"><b>Tomorrow&apos;s plan</b><br />90 minutes, built from {fmt(latest)}.</Link>
      <div className="rail-foot">
        <div className="nav-group" style={{ padding: "0 0 6px" }}>Sessions</div>
        <div className="chips" style={{ marginBottom: 14 }}>
          {dates.slice(0, 6).map((d) => <Link key={d} href={`/session/${d}`} className="chip" {...cur(`/session/${d}`)}>{fmt(d)}</Link>)}
        </div>
        <ThemePicker />
        5 Iron Golf, Clayton
      </div>
    </aside>
  );
}

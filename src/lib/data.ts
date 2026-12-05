import fs from "node:fs";
import path from "node:path";

export type Shot = {
  date: string;
  club: string;
  shot: number;
  clubSpeed: number | null;
  attack: number | null;
  ballSpeed: number | null;
  launch: number | null;
  spin: number | null;
  carry: number;
  total: number;
  apex: number | null;
};

export type ClubMeta = {
  id: string; // matches the "club" column in shots.csv
  slug: string;
  short: string;
  label: string;
  model: string;
  loft: string;
  color: string;
};

export type Summary = {
  date: string;
  club: string;
  target: number | null;
  hitPct: number | null;
  fromTarget: number | null;
};

export type SessionInfo = {
  title?: string;
  location?: string;
  focus?: string;
  notes?: string;
};

/** Side-to-side miss per shot, in yards. Negative = left of the target line, positive = right. */
export type Side = { date: string; club: string; shot: number; sideCarry: number | null; sideTotal: number | null };

export type Goal = {
  id: string;
  club: string;
  metric: "hit_pct" | "from_target" | "carry_sd" | "carry" | "total" | "spin" | "smash";
  target: number;
  direction: "up" | "down";
  title?: string;
  note?: string;
};

// One color per club, in fixed order. The hex values live in globals.css as --c0..--c6 so each theme can
// carry a palette validated against its own surface.
const CLUB_COLORS = ["var(--c0)", "var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--c6)", "var(--c7)", "var(--c8)", "var(--c9)", "var(--c10)", "var(--c11)"];

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(/*turbopackIgnore: true*/ root, rel), "utf8");
const num = (s: string | undefined) => (s === undefined || s.trim() === "" ? null : Number(s));

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.trim().split(/\r?\n/);
  const head = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).filter(Boolean).map((ln) => {
    const cells = ln.split(",");
    return Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? "").trim()]));
  });
}

let cache: ReturnType<typeof load> | null = null;

function load() {
  const clubs: ClubMeta[] = (JSON.parse(read("data/clubs.json")) as (Omit<ClubMeta, "color"> & { swatch?: number })[]).map((c, i) => ({
    ...c,
    color: CLUB_COLORS[(c.swatch ?? i) % CLUB_COLORS.length],
  }));

  const shots: Shot[] = parseCsv(read("data/shots.csv")).map((r) => ({
    date: r.date,
    club: r.club,
    shot: Number(r.shot),
    clubSpeed: num(r.club_speed_mph),
    attack: num(r.attack_angle_deg),
    ballSpeed: num(r.ball_speed_mph),
    launch: num(r.launch_angle_deg),
    spin: num(r.spin_rpm),
    carry: Number(r.carry_yds),
    total: Number(r.total_yds),
    apex: num(r.apex_ft),
  }));

  const summaries: Summary[] = parseCsv(read("data/club-summary.csv")).map((r) => ({
    date: r.date,
    club: r.club,
    target: num(r.target_yds),
    hitPct: num(r.hit_pct),
    fromTarget: num(r.from_target_yds),
  }));

  const sides: Side[] = fs.existsSync(path.join(/*turbopackIgnore: true*/ root, "data/dispersion.csv"))
    ? parseCsv(read("data/dispersion.csv")).map((r) => ({
        date: r.date, club: r.club, shot: Number(r.shot), sideCarry: num(r.side_carry_yds), sideTotal: num(r.side_total_yds),
      }))
    : [];

  const sessions: Record<string, SessionInfo> = JSON.parse(read("data/sessions.json"));
  const goals: Goal[] = JSON.parse(read("data/goals.json"));
  const dates = [...new Set(shots.map((s) => s.date))].sort();
  return { clubs, shots, summaries, sessions, goals, dates, sides };
}

export function getData() {
  return (cache ??= load());
}

export function clubBySlug(slug: string) {
  return getData().clubs.find((c) => c.slug === slug);
}

export function clubById(id: string) {
  return getData().clubs.find((c) => c.id === id);
}

/** Dispersion screenshots: public/dispersion/<date>/<club-slug>[-anything].(png|jpg|jpeg|webp) */
export function getDispersion(date: string, slug: string): string[] {
  const dir = path.join(/*turbopackIgnore: true*/ root, "public", "dispersion", date);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
    .filter((f) => f.toLowerCase().replace(/\.[a-z]+$/, "").split(/[-_]/)[0] === slug.toLowerCase())
    .sort()
    .map((f) => `/dispersion/${date}/${f}`);
}

export function allDispersion(): { date: string; slug: string; src: string }[] {
  const base = path.join(/*turbopackIgnore: true*/ root, "public", "dispersion");
  if (!fs.existsSync(base)) return [];
  const out: { date: string; slug: string; src: string }[] = [];
  for (const date of fs.readdirSync(base).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse()) {
    for (const f of fs.readdirSync(path.join(base, date)).sort()) {
      if (!/\.(png|jpe?g|webp)$/i.test(f)) continue;
      const slug = f.toLowerCase().replace(/\.[a-z]+$/, "").split(/[-_]/)[0];
      out.push({ date, slug, src: `/dispersion/${date}/${f}` });
    }
  }
  return out;
}

/** Shots for one club and day, joined with their side-to-side miss (for the dispersion map). */
export function mapShots(date: string, clubId: string) {
  const { shots, sides } = getData();
  return shots
    .filter((s) => s.date === date && s.club === clubId)
    .sort((a, b) => a.shot - b.shot)
    .map((s) => {
      const d = sides.find((x) => x.date === date && x.club === clubId && x.shot === s.shot);
      return { n: s.shot, carry: s.carry, total: s.total, sideCarry: d?.sideCarry ?? null, sideTotal: d?.sideTotal ?? null };
    });
}

// Day log and plan shifting. Everything here runs in the browser.
export type Skips = { gym?: boolean; sim?: boolean };
export type Log = Record<string, Skips>;

/** First day the log counts from. Skips before this never shift the plan. */
export const ANCHOR = "2026-12-03";
/** First day shown as "done" on the calendar unless marked skipped. */
export const FIRST_DAY = "2026-12-01";
export const LOG_KEY = "tm-log-v1";

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parse = (s: string) => new Date(s + "T12:00:00");
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
/** Monday = 0 ... Sunday = 6 */
export const dow = (s: string) => (parse(s).getDay() + 6) % 7;

function skipsBefore(log: Log, date: string, key: "gym" | "sim", onlyWeekdays: boolean) {
  let n = 0;
  for (let d = ANCHOR; d < date; d = addDays(d, 1)) {
    if (onlyWeekdays && dow(d) > 4) continue;
    if (log[d]?.[key]) n++;
  }
  return n;
}

/** Which weekday template's gym workout this date gets (0..4 = Mon..Fri), or null on weekends. */
export function gymIndex(log: Log, date: string): number | null {
  const w = dow(date);
  if (w > 4) return null;
  return (((w - skipsBefore(log, date, "gym", true)) % 5) + 5) % 5;
}
/** Which day template's sim session this date gets (0..6 = Mon..Sun). */
export function simIndex(log: Log, date: string): number {
  return (((dow(date) - skipsBefore(log, date, "sim", false)) % 7) + 7) % 7;
}
export function status(log: Log, date: string): "both" | "gym" | "sim" | "none" {
  const s = log[date] ?? {};
  if (!s.gym && !s.sim) return "both";
  if (!s.gym) return "gym";
  if (!s.sim) return "sim";
  return "none";
}

"use client";
import { useCallback, useEffect, useState } from "react";
import { LOG_KEY, type Log } from "./planlogic";
import { supabase } from "./supabase";

const EVT = "tm-log-change";
function read(): Log {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || "{}"); } catch { return {}; }
}
function write(l: Log) {
  try { localStorage.setItem(LOG_KEY, JSON.stringify(l)); } catch {}
  window.dispatchEvent(new Event(EVT));
}

/** Pull this user's rows, keep any local-only days by uploading them, and cache the result. */
async function pull(userId: string) {
  if (!supabase) return;
  const { data, error } = await supabase.from("day_log").select("date,gym_skipped,sim_skipped");
  if (error || !data) return;
  const remote: Log = {};
  for (const r of data) if (r.gym_skipped || r.sim_skipped) remote[r.date] = { ...(r.gym_skipped ? { gym: true } : {}), ...(r.sim_skipped ? { sim: true } : {}) };
  const local = read();
  const upload = Object.keys(local).filter((d) => !(d in remote)).map((d) => ({ user_id: userId, date: d, gym_skipped: !!local[d].gym, sim_skipped: !!local[d].sim }));
  if (upload.length) await supabase.from("day_log").upsert(upload);
  write({ ...local, ...remote });
}

export function useLog() {
  const [log, setLog] = useState<Log>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => { setLog(read()); setReady(true); };
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    let off = () => {};
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => { if (data.session) pull(data.session.user.id); });
      const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { if (s) pull(s.user.id); });
      off = () => sub.subscription.unsubscribe();
    }
    return () => { off(); window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const setSkip = useCallback(async (date: string, key: "gym" | "sim", skipped: boolean) => {
    const next = read();
    const cur = { ...(next[date] ?? {}) };
    if (skipped) cur[key] = true; else delete cur[key];
    if (cur.gym || cur.sim) next[date] = cur; else delete next[date];
    write(next);
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return;
    if (cur.gym || cur.sim) await supabase.from("day_log").upsert({ user_id: uid, date, gym_skipped: !!cur.gym, sim_skipped: !!cur.sim });
    else await supabase.from("day_log").delete().eq("user_id", uid).eq("date", date);
  }, []);
  return { log, ready, setSkip };
}

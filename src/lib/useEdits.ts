"use client";
import { useCallback, useEffect, useState } from "react";
import type { Block } from "@/components/DayPlan";
import { supabase } from "./supabase";

/** Per-date changes the user made to the plan. Cached on this device, synced when signed in. */
export type DayEdit = { gymStart?: number; simStart?: number; gym?: Block[]; sim?: Block[] };
export type Edits = Record<string, DayEdit>;
const KEY = "tm-plan-v1";
const EVT = "tm-plan-change";
const read = (): Edits => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const write = (e: Edits) => { try { localStorage.setItem(KEY, JSON.stringify(e)); } catch {} window.dispatchEvent(new Event(EVT)); };

async function pull(userId: string) {
  if (!supabase) return;
  const { data, error } = await supabase.from("plan_edits").select("date,edit");
  if (error || !data) return;
  const remote: Edits = {};
  for (const r of data) remote[r.date] = r.edit as DayEdit;
  const local = read();
  const upload = Object.keys(local).filter((d) => !(d in remote)).map((d) => ({ user_id: userId, date: d, edit: local[d] }));
  if (upload.length) await supabase.from("plan_edits").upsert(upload);
  write({ ...local, ...remote });
}

export function useEdits() {
  const [edits, setEdits] = useState<Edits>({});
  useEffect(() => {
    const sync = () => setEdits(read());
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
  const patch = useCallback(async (date: string, p: DayEdit) => {
    const all = read();
    all[date] = { ...(all[date] ?? {}), ...p };
    write(all);
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (uid) await supabase.from("plan_edits").upsert({ user_id: uid, date, edit: all[date] });
  }, []);
  const reset = useCallback(async (date: string) => {
    const all = read();
    delete all[date];
    write(all);
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    const uid = data.session?.user.id;
    if (uid) await supabase.from("plan_edits").delete().eq("user_id", uid).eq("date", date);
  }, []);
  return { edits, patch, reset };
}

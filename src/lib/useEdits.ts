"use client";
import { useCallback, useEffect, useState } from "react";
import type { Block } from "@/components/DayPlan";

/** Per-date changes the user made to the plan. Saved on this device. */
export type DayEdit = { gymStart?: number; simStart?: number; gym?: Block[]; sim?: Block[] };
export type Edits = Record<string, DayEdit>;
const KEY = "tm-plan-v1";
const EVT = "tm-plan-change";
const read = (): Edits => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };

export function useEdits() {
  const [edits, setEdits] = useState<Edits>({});
  useEffect(() => {
    const sync = () => setEdits(read());
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const patch = useCallback((date: string, p: DayEdit) => {
    const all = read();
    all[date] = { ...(all[date] ?? {}), ...p };
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
    window.dispatchEvent(new Event(EVT));
  }, []);
  const reset = useCallback((date: string) => {
    const all = read();
    delete all[date];
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
    window.dispatchEvent(new Event(EVT));
  }, []);
  return { edits, patch, reset };
}

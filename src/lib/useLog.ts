"use client";
import { useCallback, useEffect, useState } from "react";
import { LOG_KEY, type Log } from "./planlogic";

const EVT = "tm-log-change";
function read(): Log {
  try { return JSON.parse(localStorage.getItem(LOG_KEY) || "{}"); } catch { return {}; }
}
export function useLog() {
  const [log, setLog] = useState<Log>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => { setLog(read()); setReady(true); };
    sync();
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const setSkip = useCallback((date: string, key: "gym" | "sim", skipped: boolean) => {
    const next = read();
    const cur = { ...(next[date] ?? {}) };
    if (skipped) cur[key] = true; else delete cur[key];
    if (cur.gym || cur.sim) next[date] = cur; else delete next[date];
    try { localStorage.setItem(LOG_KEY, JSON.stringify(next)); } catch {}
    window.dispatchEvent(new Event(EVT));
  }, []);
  return { log, ready, setSkip };
}

"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/useAuth";
import { supabase } from "@/lib/supabase";

const field: React.CSSProperties = { font: "inherit", color: "var(--text)", background: "var(--bg)", border: "1px solid var(--line-2)", borderRadius: 8, padding: "10px 12px", width: "100%", boxSizing: "border-box" };
const btn: React.CSSProperties = { minHeight: 40, padding: "0 14px", borderRadius: 8, border: "1px solid var(--line-2)", background: "var(--panel-2)", color: "var(--text)", font: "inherit", cursor: "pointer" };

type Share = { token: string; enabled: boolean };

export default function AccountBar() {
  const { configured, user, ready, signIn, signUp, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [share, setShare] = useState<Share | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!supabase || !user) { setShare(null); return; }
    supabase.from("shares").select("token,enabled").maybeSingle().then(({ data }) => setShare(data as Share | null));
  }, [user]);

  if (!configured || !ready) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    if (mode === "in") { const err = await signIn(email, pw); if (err) setMsg(err); else setOpen(false); }
    else {
      const r = await signUp(email, pw);
      if (r.error) setMsg(r.error); else if (r.needsConfirm) setMsg("Check your email to confirm your account, then sign in."); else setOpen(false);
    }
    setBusy(false);
  };

  const setSharing = async (on: boolean) => {
    if (!supabase || !user) return;
    const row = { user_id: user.id, enabled: on, display_name: (user.email ?? "").split("@")[0] };
    const { data } = await supabase.from("shares").upsert(row).select("token,enabled").single();
    if (data) setShare(data as Share);
  };
  const link = share ? `${location.origin}/share?t=${share.token}` : "";

  if (!user) {
    return (
      <section className="panel" style={{ padding: 14 }}>
        {!open ? (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <span className="sub" style={{ margin: 0 }}>Sign in to keep your check-ins and plan on every device.</span>
            <button style={btn} onClick={() => setOpen(true)}>Sign in</button>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
            <b>{mode === "in" ? "Sign in" : "Create account"}</b>
            <input style={field} type="email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input style={field} type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} placeholder="Password (6+ characters)" minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} required />
            {msg && <p className="sub" style={{ margin: 0, color: "var(--bad)" }}>{msg}</p>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button style={{ ...btn, background: "var(--chalk)", color: "#111", borderColor: "var(--chalk)" }} disabled={busy}>{mode === "in" ? "Sign in" : "Create account"}</button>
              <button type="button" style={btn} onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>{mode === "in" ? "Create an account" : "I have an account"}</button>
              <button type="button" style={btn} onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        )}
      </section>
    );
  }

  return (
    <section className="panel" style={{ padding: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <span className="sub" style={{ margin: 0 }}>Signed in as {user.email}. Saved on every device.</span>
        <button style={btn} onClick={signOut}>Sign out</button>
      </div>
      <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
        <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 40 }}>
          <input type="checkbox" style={{ width: 20, height: 20 }} checked={!!share?.enabled} onChange={(e) => setSharing(e.target.checked)} />
          <span>Share my check-in calendar with friends</span>
        </label>
        {share?.enabled && (
          <div style={{ display: "grid", gap: 8 }}>
            <input style={field} readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Share link" />
            <div style={{ display: "flex", gap: 8 }}>
              <button style={btn} onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch {} }}>{copied ? "Copied" : "Copy link"}</button>
            </div>
            <p className="sub" style={{ fontSize: 12.5, margin: 0 }}>Anyone with this link can see which days you did the gym and the sim. Turn the box off to stop sharing.</p>
          </div>
        )}
      </div>
    </section>
  );
}

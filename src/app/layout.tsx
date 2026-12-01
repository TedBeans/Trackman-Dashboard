import type { Metadata, Viewport } from "next";
import "./globals.css";
import Rail from "@/components/Rail";
import { getData } from "@/lib/data";
import { clubStats, latestDate } from "@/lib/stats";

export const metadata: Metadata = {
  title: "Trackman practice log",
  description: "Winter TrackMan practice, club by club.",
  appleWebApp: { capable: true, title: "Practice log", statusBarStyle: "black-translucent" },
  openGraph: { title: "Practice log", description: "Winter TrackMan practice, club by club.", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0e0e0f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const { clubs, dates, shots } = getData();
  const latest = latestDate();
  const railClubs = clubs.map((c) => {
    const st = clubStats(latest, c.id);
    return {
      slug: c.slug, label: c.label, color: c.color,
      carry: st?.carry ?? null, hit: st?.hitPct ?? null,
      offPct: st && st.fromTarget !== null && st.target ? st.fromTarget / st.target : null, off: st?.fromTarget ?? null,
      bars: shots.filter((x) => x.date === latest && x.club === c.id).slice(0, 7).map((x) => x.carry),
    };
  });
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("tm-theme-v2");if(t&&t!=="graphite")document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body>
        <div className="shell">
          <Rail clubs={railClubs} dates={[...dates].reverse()} latest={latest} />
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}

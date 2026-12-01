import type { Metadata } from "next";
import "./globals.css";
import Rail from "@/components/Rail";
import { getData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Trackman practice log",
  description: "Daily TrackMan practice data, club by club.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const { clubs, dates } = getData();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("tm-theme");if(t&&t!=="turf")document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body>
        <div className="shell">
          <Rail clubs={clubs.map(({ slug, short, label, color }) => ({ slug, short, label, color }))} dates={[...dates].reverse()} />
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}

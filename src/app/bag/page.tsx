import BagAnalysis from "@/components/BagAnalysis";
import { bagRows } from "@/lib/views";
import { GOOD } from "@/lib/stats";

export const metadata = { title: "Bag analysis" };

export default function BagPage() {
  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <h2>Bag analysis</h2>
          <p className="sub">Every shot logged, and how many were good. Lowest good-shot rate first, so the top of the list is where practice pays off most. Tap a club to see each shot and why it was called good or left out.</p>
        </div>
        <BagAnalysis rows={bagRows()} />
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>What counts as a good shot</h2>
          <p className="sub">Each club and day is judged against its own median, and only in the direction that hurts. A long carry is never a reason to leave a shot out.</p>
        </div>
        <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8 }}>
          <li><b>Every club:</b> carry can&apos;t be more than {GOOD.carryShortPct * 100}% short of the median.</li>
          <li><b>Irons, wedges and hybrids:</b> roll-out (total minus carry) can&apos;t run more than {GOOD.rollOverPct * 100}% past the median roll, and never judged tighter than {GOOD.rollOverMin} yds past it. Little or no roll is what you want.</li>
          <li><b>Driver and woods:</b> spin can&apos;t run more than {GOOD.spinHighPct * 100}% above the median. Roll doesn&apos;t count.</li>
        </ul>
        <p className="sub" style={{ marginTop: 12 }}>Days with fewer than 5 shots for a club count every shot as good. This measures mishits and bad roll, not whether you hit your target number.</p>
      </section>
    </div>
  );
}

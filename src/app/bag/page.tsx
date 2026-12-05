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
          <p className="sub">Each day and club is judged against its own median, so there are no targets to set by hand. A shot is left out when any one of these is true:</p>
        </div>
        <ul style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8 }}>
          <li><b>Carry</b> is more than {GOOD.carryPct * 100}% away from the median carry.</li>
          <li><b>Spin</b> is more than {GOOD.spinPct * 100}% away from the median spin (needs at least 3 shots with spin).</li>
          <li><b>Roll-out</b> (total minus carry) is more than {Math.round(GOOD.rollPct * 100)}% away from the median roll, with a floor of {GOOD.rollMin} yds so low-roll clubs aren&apos;t judged too tightly.</li>
        </ul>
        <p className="sub" style={{ marginTop: 12 }}>Days with fewer than 5 shots for a club count every shot as good. The rule measures consistency, not whether you hit your target, so a tight cluster that is all short still looks good.</p>
      </section>
    </div>
  );
}

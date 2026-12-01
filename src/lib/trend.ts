import { getData } from "./data";
import { history, METRICS, type MetricKey } from "./stats";
import type { TrendMetric } from "@/components/TrendPanel";

export function buildMetrics(clubIds: string[], keys: MetricKey[], withBand = false): TrendMetric[] {
  const { clubs } = getData();
  return keys.map((key) => ({
    key,
    label: METRICS[key].label,
    unit: METRICS[key].unit,
    digits: METRICS[key].digits,
    series: clubIds.map((id) => {
      const meta = clubs.find((c) => c.id === id)!;
      return {
        id,
        label: meta.short,
        color: meta.color,
        points: history(id, key).map((h) => ({
          date: h.date,
          value: h.value,
          ...(withBand && key === "carry" ? { lo: h.stats.carryMin, hi: h.stats.carryMax } : {}),
        })),
      };
    }),
  }));
}

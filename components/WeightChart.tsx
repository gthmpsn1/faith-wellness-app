"use client";

import { useMemo, useState } from "react";

type Point = { loggedDate: string; weightLb: number };

const RANGES = [
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
  { label: "6M", days: 180 },
  { label: "All", days: null as number | null },
];

/** Simple hand-rolled SVG line chart — no charting library needed for this data volume. */
export function WeightChart({
  points,
  goalWeightLb,
}: {
  points: Point[];
  goalWeightLb: number | null;
}) {
  const [rangeIdx, setRangeIdx] = useState(RANGES.length - 1); // default: All

  const filtered = useMemo(() => {
    const days = RANGES[rangeIdx].days;
    if (days == null) return points;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return points.filter((p) => new Date(p.loggedDate).getTime() >= cutoff);
  }, [points, rangeIdx]);

  const width = 320;
  const height = 160;
  const padding = 24;

  const weights = filtered.map((p) => p.weightLb);
  const allValues = goalWeightLb ? [...weights, goalWeightLb] : weights;
  const minW = allValues.length ? Math.min(...allValues) : 0;
  const maxW = allValues.length ? Math.max(...allValues) : 1;
  const span = maxW - minW || 1;

  function xFor(i: number) {
    if (filtered.length <= 1) return width / 2;
    return padding + (i / (filtered.length - 1)) * (width - padding * 2);
  }
  function yFor(w: number) {
    return height - padding - ((w - minW) / span) * (height - padding * 2);
  }

  const linePath = filtered
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(p.weightLb).toFixed(1)}`)
    .join(" ");

  return (
    <div>
      <div className="flex gap-2 mb-2">
        {RANGES.map((r, i) => (
          <button
            key={r.label}
            type="button"
            onClick={() => setRangeIdx(i)}
            className={`text-xs px-2 py-1 rounded-full border transition ${
              i === rangeIdx
                ? "bg-green-600 text-white border-green-600"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-slate-500">No weigh-ins logged yet in this range.</p>
      ) : (
        <>
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
            {goalWeightLb != null && (
              <line
                x1={padding}
                x2={width - padding}
                y1={yFor(goalWeightLb)}
                y2={yFor(goalWeightLb)}
                stroke="#86efac"
                strokeWidth={2}
                strokeDasharray="4 4"
              />
            )}
            <path d={linePath} fill="none" stroke="#16a34a" strokeWidth={2.5} />
            {filtered.map((p, i) => (
              <circle key={p.loggedDate} cx={xFor(i)} cy={yFor(p.weightLb)} r={3} fill="#16a34a" />
            ))}
          </svg>
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>{filtered[0].loggedDate}</span>
            <span>{filtered[filtered.length - 1].loggedDate}</span>
          </div>
        </>
      )}
    </div>
  );
}

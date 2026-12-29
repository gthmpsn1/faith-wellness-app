"use client";

import { useMemo, useState } from "react";

export type ChartPoint = { date: string; value: number }; // date = YYYY-MM-DD
export type ChartZone = { from: number; to: number; color: string; label: string };

const RANGES = [
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
  { label: "6M", days: 180 },
  { label: "All", days: null as number | null },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const toMs = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
const fromMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function shortDate(d: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(toMs(d))
  );
}

/**
 * Time-based line chart (hand-rolled SVG). The x-axis is real calendar
 * time, so a pace line can be drawn even with a single weigh-in: the view
 * always spans at least 4 weeks, running forward from the first entry
 * when there isn't much history yet.
 */
export function TimeChart({
  points,
  today,
  unit,
  decimals = 1,
  goalValue = null,
  paceLine = null,
  zones = [],
  defaultRange = 1,
}: {
  points: ChartPoint[];
  today: string;
  unit: string;
  decimals?: number;
  goalValue?: number | null;
  /** Straight line from (startDate, startValue) dropping perPerWeek each week, floored at goalValue. */
  paceLine?: { startDate: string; startValue: number; perWeek: number; label: string } | null;
  zones?: ChartZone[];
  defaultRange?: number;
}) {
  const [rangeIdx, setRangeIdx] = useState(defaultRange);

  const chart = useMemo(() => {
    if (points.length === 0) return null;
    const firstMs = toMs(points[0].date);
    const lastMs = Math.max(toMs(points[points.length - 1].date), toMs(today));
    const days = RANGES[rangeIdx].days;
    const startMs = days == null ? firstMs : Math.max(firstMs, lastMs - days * DAY_MS);
    const endMs = Math.max(lastMs, startMs + 28 * DAY_MS);

    const visible = points.filter((p) => toMs(p.date) >= startMs);

    const paceAt = (ms: number) => {
      if (!paceLine) return null;
      const weeks = (ms - toMs(paceLine.startDate)) / (7 * DAY_MS);
      const v = paceLine.startValue - paceLine.perWeek * weeks;
      return goalValue != null ? Math.max(goalValue, v) : v;
    };
    let pacePts: { ms: number; v: number }[] = [];
    if (paceLine) {
      const s = Math.max(startMs, toMs(paceLine.startDate));
      const raw = [s, endMs];
      if (goalValue != null && paceLine.perWeek > 0) {
        const hitMs =
          toMs(paceLine.startDate) + ((paceLine.startValue - goalValue) / paceLine.perWeek) * 7 * DAY_MS;
        if (hitMs > s && hitMs < endMs) raw.splice(1, 0, hitMs);
      }
      pacePts = raw.map((ms) => ({ ms, v: paceAt(ms)! }));
    }

    const values = [...visible.map((p) => p.value), ...pacePts.map((p) => p.v)];
    if (goalValue != null) values.push(goalValue);
    let minV = Math.min(...values);
    let maxV = Math.max(...values);
    const pad = Math.max(1, (maxV - minV) * 0.1);
    minV -= pad;
    maxV += pad;

    return { startMs, endMs, visible, pacePts, minV, maxV };
  }, [points, today, rangeIdx, paceLine, goalValue]);

  const width = 320;
  const height = 170;
  const padX = 16;
  const padY = 14;

  return (
    <div>
      <div className="flex gap-2 mb-2">
        {RANGES.map((r, i) => (
          <button
            key={r.label}
            type="button"
            onClick={() => setRangeIdx(i)}
            className={`text-xs px-2 py-1 rounded-full border transition ${
              i === rangeIdx ? "bg-green-600 text-white border-green-600" : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {!chart ? (
        <p className="text-sm text-slate-500">Nothing logged yet.</p>
      ) : (
        (() => {
          const { startMs, endMs, visible, pacePts, minV, maxV } = chart;
          const x = (ms: number) => padX + ((ms - startMs) / (endMs - startMs)) * (width - padX * 2);
          const y = (v: number) => height - padY - ((v - minV) / (maxV - minV)) * (height - padY * 2);
          const clampY = (v: number) => Math.max(minV, Math.min(maxV, v));
          const line = visible
            .map((p, i) => `${i === 0 ? "M" : "L"} ${x(toMs(p.date)).toFixed(1)} ${y(p.value).toFixed(1)}`)
            .join(" ");
          const midMs = startMs + (endMs - startMs) / 2;

          return (
            <>
              <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
                {zones.map((z) => {
                  const top = y(clampY(z.to));
                  const bottom = y(clampY(z.from));
                  if (bottom - top <= 0) return null;
                  return (
                    <rect
                      key={z.label}
                      x={padX}
                      width={width - padX * 2}
                      y={top}
                      height={bottom - top}
                      fill={z.color}
                      opacity={0.18}
                    />
                  );
                })}
                {goalValue != null && (
                  <line
                    x1={padX}
                    x2={width - padX}
                    y1={y(goalValue)}
                    y2={y(goalValue)}
                    stroke="#86efac"
                    strokeWidth={2}
                    strokeDasharray="2 4"
                  />
                )}
                {pacePts.length > 1 && (
                  <path
                    d={pacePts.map((p, i) => `${i === 0 ? "M" : "L"} ${x(p.ms).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ")}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                )}
                <path d={line} fill="none" stroke="#16a34a" strokeWidth={2.5} />
                {visible.map((p) => (
                  <circle key={p.date} cx={x(toMs(p.date))} cy={y(p.value)} r={3.5} fill="#16a34a" />
                ))}
              </svg>
              <div className="flex justify-between text-xs text-slate-500 mt-1 px-1">
                <span>{shortDate(fromMs(startMs))}</span>
                <span>{shortDate(fromMs(midMs))}</span>
                <span>{shortDate(fromMs(endMs))}</span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-2">
                <span className="flex items-center gap-1">
                  <span className="inline-block w-4 h-0.5 bg-green-600" /> Your {unit}
                </span>
                {pacePts.length > 1 && paceLine && (
                  <span className="flex items-center gap-1">
                    <span className="inline-block w-4 border-t-2 border-dashed border-amber-500" /> {paceLine.label}
                  </span>
                )}
                {goalValue != null && (
                  <span className="flex items-center gap-1">
                    <span className="inline-block w-4 border-t-2 border-dotted border-green-300" /> Goal{" "}
                    {goalValue.toFixed(decimals)}
                  </span>
                )}
                {zones.map((z) => (
                  <span key={z.label} className="flex items-center gap-1">
                    <span className="inline-block w-3 h-3 rounded-sm" style={{ background: z.color, opacity: 0.4 }} />
                    {z.label}
                  </span>
                ))}
              </div>
            </>
          );
        })()
      )}
    </div>
  );
}

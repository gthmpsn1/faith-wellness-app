"use client";

import { useMemo, useState } from "react";

export type ChartPoint = { date: string; value: number }; // date = YYYY-MM-DD
export type ChartZone = { from: number; to: number; color: string; label: string };

const RANGES = [
  { label: "1M", days: 30 },
  { label: "3M", days: 90 },
  { label: "6M", days: 180 },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const toMs = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
const fromMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const step = (ticks: number[]) => (ticks.length > 1 ? ticks[1] - ticks[0] : 1);

function shortDate(d: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(toMs(d))
  );
}

/**
 * Time-based line chart (hand-rolled SVG). The x-axis is real calendar
 * time: 1M / 3M / 6M show that many months starting from the first
 * weigh-in (6M by default), so the pace line shows where you're headed. The y-axis is
 * labeled with the chart's own units (pounds or BMI).
 */
export function TimeChart({
  points,
  today,
  unit,
  axisLabel,
  decimals = 1,
  goalValue = null,
  paceLine = null,
  zones = [],
  defaultRange = 2,
}: {
  points: ChartPoint[];
  today: string;
  unit: string;
  axisLabel: string;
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
    const days = RANGES[rangeIdx].days;
    // The window starts at the first weigh-in and runs forward, so the
    // pace line projects ahead. Once there's more history than the
    // window holds, it slides so today stays in view.
    const firstMs = toMs(points[0].date);
    const nowMs = Math.max(toMs(points[points.length - 1].date), toMs(today));
    const startMs = Math.max(firstMs, nowMs - Math.round(days * 0.8) * DAY_MS);
    const endMs = startMs + days * DAY_MS;

    const visible = points.filter((p) => toMs(p.date) >= startMs && toMs(p.date) <= endMs);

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
    if (values.length === 0) values.push(points[points.length - 1].value);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const pad = Math.max(1, (rawMax - rawMin) * 0.1);
    // Round to tidy steps so the y-axis labels read cleanly.
    const span = rawMax - rawMin + pad * 2;
    const step = span <= 4 ? 1 : span <= 10 ? 2 : span <= 25 ? 5 : span <= 50 ? 10 : 20;
    const minV = Math.floor((rawMin - pad) / step) * step;
    const maxV = Math.ceil((rawMax + pad) / step) * step;
    const ticks: number[] = [];
    for (let v = minV; v <= maxV + 1e-9; v += step) ticks.push(v);

    return { startMs, endMs, visible, pacePts, minV, maxV, ticks };
  }, [points, today, rangeIdx, paceLine, goalValue]);

  const width = 320;
  const height = 180;
  const padLeft = 34; // room for y-axis labels
  const padRight = 10;
  const padY = 12;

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
          const { startMs, endMs, visible, pacePts, minV, maxV, ticks } = chart;
          const x = (ms: number) => padLeft + ((ms - startMs) / (endMs - startMs)) * (width - padLeft - padRight);
          const y = (v: number) => height - padY - ((v - minV) / (maxV - minV)) * (height - padY * 2);
          const clampY = (v: number) => Math.max(minV, Math.min(maxV, v));
          const line = visible
            .map((p, i) => `${i === 0 ? "M" : "L"} ${x(toMs(p.date)).toFixed(1)} ${y(p.value).toFixed(1)}`)
            .join(" ");
          const midMs = startMs + (endMs - startMs) / 2;

          return (
            <>
              <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
                {ticks.map((t) => (
                  <g key={t}>
                    <line x1={padLeft} x2={width - padRight} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeWidth={1} />
                    <text x={padLeft - 5} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill="#64748b">
                      {t.toFixed(step(ticks) < 1 ? 1 : 0)}
                    </text>
                  </g>
                ))}
                <text x={2} y={padY - 2} fontSize={9} fill="#94a3b8">
                  {axisLabel}
                </text>
                {/* Today */}
                <line x1={x(toMs(today))} x2={x(toMs(today))} y1={padY} y2={height - padY} stroke="#cbd5e1" strokeDasharray="2 3" />
                {zones.map((z) => {
                  const top = y(clampY(z.to));
                  const bottom = y(clampY(z.from));
                  if (bottom - top <= 0) return null;
                  return (
                    <rect
                      key={z.label}
                      x={padLeft}
                      width={width - padLeft - padRight}
                      y={top}
                      height={bottom - top}
                      fill={z.color}
                      opacity={0.18}
                    />
                  );
                })}
                {goalValue != null && (
                  <line
                    x1={padLeft}
                    x2={width - padRight}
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
              <div className="flex justify-between text-xs text-slate-500 mt-1" style={{ paddingLeft: `${(padLeft / width) * 100}%` }}>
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

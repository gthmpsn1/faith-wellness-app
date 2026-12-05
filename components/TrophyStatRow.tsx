import { AppIcon, type AppIconName } from "./AppIcon";

const STATS: { label: string; icon: AppIconName }[] = [
  { label: "Daily", icon: "daily-trophy" },
  { label: "Weekly", icon: "weekly-trophy" },
  { label: "Monthly", icon: "monthly-trophy" },
  { label: "Versus", icon: "versus" },
  { label: "All-Time", icon: "all-time-leader" },
];

/**
 * Matches the mockup's icon-and-number row, plus a "Versus" column for the
 * head-to-head match-up feature. Daily/Weekly/Monthly are computed live
 * (see getTrophyCounts); Versus and All-Time are still stubbed at 0 until
 * the Versus Match-Up / Leaderboards phases exist.
 */
export function TrophyStatRow({
  values = [0, 0, 0, 0, 0],
  bare = false,
}: {
  values?: [number, number, number, number, number];
  bare?: boolean;
}) {
  const grid = (
    <div className="grid grid-cols-5 gap-1 text-center">
      {STATS.map(({ label, icon }, i) => (
        <div key={label}>
          <p className="text-xs font-semibold text-slate-500 leading-tight">{label}</p>
          <AppIcon name={icon} size={72} className="mx-auto" />
          <p className="font-bold text-slate-900 text-xl leading-tight">{values[i]}</p>
        </div>
      ))}
    </div>
  );

  if (bare) return grid;

  return <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-3">{grid}</div>;
}

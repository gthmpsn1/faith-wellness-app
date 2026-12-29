import type { ReactNode } from "react";
import { AppIcon, type AppIconName } from "./AppIcon";
import type { TrophySummary } from "@/lib/stats";

function Tile({ label, icon, value }: { label: string; icon: ReactNode; value: number }) {
  return (
    <div className="flex flex-col items-center text-center">
      <p className="text-[11px] font-semibold text-slate-500 leading-tight h-7 flex items-end justify-center">
        {label}
      </p>
      <div className="h-14 flex items-center justify-center">{icon}</div>
      <p className="font-bold text-slate-900 text-xl leading-tight">{value}</p>
    </div>
  );
}

const icon = (name: AppIconName) => <AppIcon name={name} size={52} />;
const medal = (
  <span className="text-4xl leading-none" aria-hidden>
    🏅
  </span>
);

/**
 * "My Trophies" — two rows. Row 1 is everything earned against yourself
 * (milestones, daily, weekly, monthly) plus the all-time total of every
 * trophy. Row 2 is head-to-head Versus wins against the rest of the
 * family (ties share the win).
 */
export function MyTrophies({ trophies }: { trophies: TrophySummary }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-3 space-y-3">
      <div>
        <h3 className="font-bold text-base text-slate-800 px-1 mb-1">My Trophies</h3>
        <div className="grid grid-cols-5 gap-1">
          <Tile label="Milestones" icon={medal} value={trophies.milestones} />
          <Tile label="Daily" icon={icon("daily-trophy")} value={trophies.daily} />
          <Tile label="Weekly" icon={icon("weekly-trophy")} value={trophies.weekly} />
          <Tile label="Monthly" icon={icon("monthly-trophy")} value={trophies.monthly} />
          <Tile label="All-Time" icon={icon("all-time-leader")} value={trophies.allTime} />
        </div>
      </div>

      <div className="border-t border-slate-100 pt-2">
        <h3 className="font-bold text-base text-slate-800 px-1">Versus</h3>
        <p className="text-xs text-slate-500 px-1 mb-1">Head to head with the family. Ties share the win.</p>
        <div className="grid grid-cols-4 gap-1">
          <Tile label="Monthly Challenges" icon={icon("versus")} value={trophies.versusMonthly} />
          <Tile label="Weekly % Lost" icon={icon("percent-lost")} value={trophies.versusWeeklyPct} />
          <Tile label="Monthly % Lost" icon={icon("percent-lost")} value={trophies.versusMonthlyPct} />
          <Tile label="All-Time Versus" icon={icon("versus")} value={trophies.versusTotal} />
        </div>
      </div>
    </div>
  );
}

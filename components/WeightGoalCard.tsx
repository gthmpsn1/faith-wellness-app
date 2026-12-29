import Link from "next/link";
import { ProgressRing } from "./ProgressRing";
import { AppIcon } from "./AppIcon";
import { StatRow } from "./StatRow";
import { formatWeight } from "@/lib/format";

/**
 * "My Weight Loss Goal" — progress ring + current weight, BMI, goal weight
 * and weekly pace. Shared between the Home screen and the Progress page.
 * Anything missing says what's missing and points to the profile.
 */
export function WeightGoalCard({
  progressPct,
  lastWeightLb,
  bmi,
  goalWeightLb,
  weeklyPaceLb,
}: {
  progressPct: number | null;
  lastWeightLb: number;
  bmi: number | null;
  goalWeightLb: number | null;
  weeklyPaceLb: number | null;
}) {
  const missing = bmi == null || !goalWeightLb || !weeklyPaceLb;

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm px-4 py-2.5">
      <h3 className="font-bold text-base text-slate-800 mb-1.5">My Weight Loss Goal</h3>
      <div className="flex items-center gap-4">
        <ProgressRing percent={progressPct ?? 0} label="to goal" />
        <div className="flex-1 space-y-2 text-sm">
          <StatRow
            icon={<AppIcon name="weight-scale" size={48} />}
            label="Current Weight"
            value={`${formatWeight(lastWeightLb)} lb`}
          />
          <StatRow
            icon={<AppIcon name="bmi" size={48} />}
            label="BMI"
            value={bmi != null ? bmi.toFixed(1) : "Height needed"}
            muted={bmi == null}
          />
          <StatRow
            icon={<AppIcon name="percent-to-goal" size={48} />}
            label="Goal Weight"
            value={goalWeightLb ? `${formatWeight(goalWeightLb)} lb` : "Goal weight needed"}
            muted={!goalWeightLb}
          />
          <StatRow
            icon={<AppIcon name="calendar-date" size={48} />}
            label="Weekly Goal"
            value={weeklyPaceLb ? `Lose ${formatWeight(weeklyPaceLb)} lb` : "Weekly pace needed"}
            muted={!weeklyPaceLb}
          />
        </div>
      </div>
      {missing && (
        <Link
          href="/me"
          className="block mt-2 mb-0.5 text-center text-xs font-semibold text-green-700 underline"
        >
          Complete the missing info in your profile
        </Link>
      )}
    </div>
  );
}

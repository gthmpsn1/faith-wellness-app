import { ProgressRing } from "./ProgressRing";
import { AppIcon } from "./AppIcon";
import { StatRow } from "./StatRow";
import { formatWeight } from "@/lib/format";

/**
 * "My Weight Loss Goal" — progress ring + current/goal/weekly-pace stats.
 * Shared between the Home screen and the Weight & Goals page so the two
 * stay in sync automatically.
 */
export function WeightGoalCard({
  progressPct,
  lastWeightLb,
  goalWeightLb,
  weeklyPaceLb,
}: {
  progressPct: number | null;
  lastWeightLb: number;
  goalWeightLb: number | null;
  weeklyPaceLb: number | null;
}) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm px-4 py-2.5">
      <h3 className="font-bold text-base text-slate-800 mb-1.5">My Weight Loss Goal</h3>
      <div className="flex items-center gap-4">
        <ProgressRing percent={progressPct ?? 0} label="to goal" />
        <div className="flex-1 space-y-2.5 text-sm">
          <StatRow
            icon={<AppIcon name="weight-scale" size={56} />}
            label="Current Weight"
            value={`${formatWeight(lastWeightLb)} lb`}
          />
          <StatRow
            icon={<AppIcon name="percent-to-goal" size={56} />}
            label="Goal Weight"
            value={goalWeightLb ? `${formatWeight(goalWeightLb)} lb` : "Not set"}
          />
          <StatRow
            icon={<AppIcon name="calendar-date" size={56} />}
            label="Weekly Goal"
            value={weeklyPaceLb ? `Lose ${formatWeight(weeklyPaceLb)} lb` : "Not set"}
          />
        </div>
      </div>
    </div>
  );
}

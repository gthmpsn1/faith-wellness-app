import { WeeklyProgressRow } from "./WeeklyProgressRow";

/**
 * "Weekly Challenge" — fills in on its own from the Daily Challenge, no
 * tapping here. Water, weight and devotion each need 5 days of the week
 * (any days), exercise needs 3; hitting all four earns the weekly trophy.
 */
export function WeeklyChallenges({
  waterDays,
  weightDays,
  devotionDays,
  exerciseDays,
  dailyTarget,
  exerciseTarget,
}: {
  waterDays: number;
  weightDays: number;
  devotionDays: number;
  exerciseDays: number;
  dailyTarget: number;
  exerciseTarget: number;
}) {
  return (
    <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
      <div className="px-5 py-5 bg-amber-500">
        <h3 className="font-extrabold text-2xl text-white leading-tight">Weekly Challenge</h3>
        <p className="text-sm text-amber-50 mt-0.5">
          Fills in automatically from your Daily Challenge. Complete all to earn a weekly trophy.
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        <WeeklyProgressRow
          icon="water"
          title="Water"
          subtitle={`${dailyTarget} days needed this week`}
          total={dailyTarget}
          filled={Math.min(waterDays, dailyTarget)}
        />
        <WeeklyProgressRow
          icon="weight-scale"
          title="Weight"
          subtitle={`${dailyTarget} days needed this week`}
          total={dailyTarget}
          filled={Math.min(weightDays, dailyTarget)}
        />
        <WeeklyProgressRow
          icon="devotion-bible"
          title="Devotion"
          subtitle={`${dailyTarget} days needed this week`}
          total={dailyTarget}
          filled={Math.min(devotionDays, dailyTarget)}
        />
        <WeeklyProgressRow
          icon="exercise"
          title="Exercise"
          subtitle={`${exerciseTarget} days needed this week`}
          total={exerciseTarget}
          filled={Math.min(exerciseDays, exerciseTarget)}
        />
      </div>
    </div>
  );
}

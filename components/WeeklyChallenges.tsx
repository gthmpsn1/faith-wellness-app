import { WeeklyProgressRow } from "./WeeklyProgressRow";
import { WorkoutTracker } from "./WorkoutTracker";

/**
 * "Weekly Challenges" — solid-gold header (no icon, no illustration) over
 * two rows: a read-only Daily Challenges progress row (check-slots, one
 * per day needed) and the tappable Exercise row. Earning the weekly
 * trophy needs both: 5 days of daily challenges AND 3 workouts.
 */
export function WeeklyChallenges({
  dailyCompleteDays,
  dailyTarget,
  workoutTaps,
}: {
  dailyCompleteDays: number;
  dailyTarget: number;
  workoutTaps: number;
}) {
  return (
    <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
      <div className="px-5 py-5 bg-amber-500">
        <h3 className="font-extrabold text-2xl text-white leading-tight">Weekly Challenges</h3>
        <p className="text-sm text-amber-50 mt-0.5">
          Complete {dailyTarget} days of daily challenges and 3 workouts to earn a trophy.
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        <WeeklyProgressRow
          icon="daily-trophy"
          title="Daily Challenges"
          subtitle={`${dailyTarget} days needed this week.`}
          total={dailyTarget}
          filled={dailyCompleteDays}
        />
        <WorkoutTracker initialTaps={workoutTaps} />
      </div>
    </div>
  );
}

import { WeeklyProgressRow } from "./WeeklyProgressRow";
import { WorkoutTracker } from "./WorkoutTracker";

/**
 * "Weekly Challenges" — solid-gold header (no icon, no illustration) over
 * the same categories as Today's Challenges (Water, Weight, Devotion),
 * each tracked independently across the week, plus Exercise. Unlike the
 * daily trophy, these don't need to land on the same day — 5 water days,
 * 5 weight days and 5 devotion days (any days) plus 3 workouts earns the
 * weekly trophy, even in a week with no daily trophy at all. Water/
 * Weight/Devotion update live from daily input; Exercise is its own
 * weekly tap counter (there's no "daily exercise" to derive it from).
 */
export function WeeklyChallenges({
  waterDays,
  weightDays,
  devotionDays,
  dailyTarget,
  workoutTaps,
}: {
  waterDays: number;
  weightDays: number;
  devotionDays: number;
  dailyTarget: number;
  workoutTaps: number;
}) {
  return (
    <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
      <div className="px-5 py-5 bg-amber-500">
        <h3 className="font-extrabold text-2xl text-white leading-tight">Weekly Challenges</h3>
        <p className="text-sm text-amber-50 mt-0.5">
          {dailyTarget} days each of Water, Weight &amp; Devotion, plus 3 workouts, earns a trophy.
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        <WeeklyProgressRow
          icon="water"
          title="Water"
          subtitle={`${dailyTarget} days needed this week.`}
          total={dailyTarget}
          filled={waterDays}
        />
        <WeeklyProgressRow
          icon="weight-scale"
          title="Weight"
          subtitle={`${dailyTarget} days needed this week.`}
          total={dailyTarget}
          filled={weightDays}
        />
        <WeeklyProgressRow
          icon="devotion-bible"
          title="Devotion"
          subtitle={`${dailyTarget} days needed this week.`}
          total={dailyTarget}
          filled={devotionDays}
        />
        <WorkoutTracker initialTaps={workoutTaps} />
      </div>
    </div>
  );
}

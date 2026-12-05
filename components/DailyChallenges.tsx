import { WaterTracker } from "./WaterTracker";
import { WeighInCard } from "./WeighInCard";
import { DevotionCheckbox } from "./DevotionCheckbox";
import { WorkoutTracker } from "./WorkoutTracker";

/**
 * "Today's Challenges" — one card grouping the four daily/weekly habit
 * trackers. Water, Weigh-in & Devotion together earn the daily trophy;
 * Exercise is tracked per-week (3 taps) and called out separately.
 */
export function DailyChallenges({
  waterCount,
  weighedInToday,
  lastWeightLb,
  devotionDone,
  workoutTaps,
}: {
  waterCount: number;
  weighedInToday: boolean;
  lastWeightLb: number | null;
  devotionDone: boolean;
  workoutTaps: number;
}) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
      <h3 className="font-bold text-base text-slate-800">Today&apos;s Challenges</h3>
      <p className="text-xs text-slate-500 mb-3">
        Complete Water, Weigh-in &amp; Devotion to earn today&apos;s trophy
      </p>

      <div className="space-y-4 [&>*+*]:pt-4 [&>*+*]:border-t [&>*+*]:border-slate-100">
        <WaterTracker initialCount={waterCount} />
        <WeighInCard weighedInToday={weighedInToday} lastWeightLb={lastWeightLb} />
        <DevotionCheckbox initialDone={devotionDone} />
        <WorkoutTracker initialTaps={workoutTaps} />
      </div>
    </div>
  );
}

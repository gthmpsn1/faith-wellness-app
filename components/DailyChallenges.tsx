import { WaterTracker } from "./WaterTracker";
import { WeighInRow } from "./WeighInRow";
import { DevotionCheckbox } from "./DevotionCheckbox";
import { WorkoutTracker } from "./WorkoutTracker";
import { AppIcon } from "./AppIcon";

/**
 * "Today's Challenges" — an illustrated header (goal icon + title +
 * instruction) over a checklist of rows: Water, Weight, Devotion and
 * Exercise. Water/Weigh-in/Devotion together earn the daily trophy;
 * Exercise is tracked per-week (3 taps).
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
    <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
      {/* Illustrated header: rolling hills + sun behind the title */}
      <div className="relative px-5 pt-5 pb-8 overflow-hidden bg-gradient-to-b from-green-100 via-green-50 to-white">
        <div className="absolute -top-3 right-5 w-12 h-12 rounded-full bg-yellow-200 blur-[2px]" />
        <div className="absolute -top-1 right-7 w-8 h-8 rounded-full bg-yellow-300" />
        <svg
          className="absolute inset-x-0 bottom-0 w-full h-14 text-green-200/80"
          viewBox="0 0 400 60"
          preserveAspectRatio="none"
          fill="currentColor"
        >
          <path d="M0 40 Q100 5 200 30 T400 15 V60 H0 Z" />
        </svg>
        <svg
          className="absolute inset-x-0 bottom-0 w-full h-9 text-green-300/70"
          viewBox="0 0 400 40"
          preserveAspectRatio="none"
          fill="currentColor"
        >
          <path d="M0 28 Q120 2 240 22 T400 12 V40 H0 Z" />
        </svg>

        <div className="relative flex items-start gap-3">
          <div className="shrink-0 w-12 h-12 rounded-full bg-white border-2 border-green-600 flex items-center justify-center shadow-sm">
            <AppIcon name="percent-to-goal" size={30} />
          </div>
          <div>
            <h3 className="font-extrabold text-2xl text-slate-900 leading-tight">Today&apos;s Challenges</h3>
            <p className="text-sm text-slate-600 mt-0.5">Tap each one as you complete it.</p>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        <WaterTracker initialCount={waterCount} />
        <WeighInRow weighedInToday={weighedInToday} lastWeightLb={lastWeightLb} />
        <DevotionCheckbox initialDone={devotionDone} />
        <WorkoutTracker initialTaps={workoutTaps} />
      </div>
    </div>
  );
}

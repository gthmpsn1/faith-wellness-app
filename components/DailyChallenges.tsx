import Image from "next/image";
import { WaterTracker } from "./WaterTracker";
import { WeighInRow } from "./WeighInRow";
import { DevotionCheckbox } from "./DevotionCheckbox";
import { WorkoutTracker } from "./WorkoutTracker";

/**
 * "Today's Challenges" — a sunrise-over-hills header photo with the title
 * + instruction over it, above a checklist of rows: Water, Weight,
 * Devotion and Exercise. Water/Weigh-in/Devotion together earn the daily
 * trophy; Exercise is tracked per-week (3 taps).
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
      {/* Sunrise-over-hills header photo, with the title + instruction over it */}
      <div className="relative px-5 pt-5 pb-8 overflow-hidden">
        <Image
          src="/challenges-header.png"
          alt=""
          fill
          sizes="400px"
          className="object-cover"
        />
        <div className="relative">
          <h3 className="font-extrabold text-2xl text-slate-900 leading-tight">Today&apos;s Challenges</h3>
          <p className="text-sm text-slate-600 mt-0.5">Tap each one as you complete it.</p>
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

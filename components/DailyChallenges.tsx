import Image from "next/image";
import { WaterTracker } from "./WaterTracker";
import { WeighInRow } from "./WeighInRow";
import { DevotionCheckbox } from "./DevotionCheckbox";
import { ExerciseCheckbox } from "./ExerciseCheckbox";

/**
 * "Daily Challenge" — water, weight, devotion and exercise. Completing any
 * 3 of the 4 on the same day earns the daily trophy.
 */
export function DailyChallenges({
  waterCount,
  weighedInToday,
  lastWeightLb,
  devotionDone,
  exerciseDone,
}: {
  waterCount: number;
  weighedInToday: boolean;
  lastWeightLb: number | null;
  devotionDone: boolean;
  exerciseDone: boolean;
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
          <h3 className="font-extrabold text-2xl text-slate-900 leading-tight">Daily Challenge</h3>
          <p className="text-sm text-slate-600 mt-0.5">Tap each one as you complete it.</p>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        <WaterTracker initialCount={waterCount} />
        <WeighInRow weighedInToday={weighedInToday} lastWeightLb={lastWeightLb} />
        <DevotionCheckbox initialDone={devotionDone} />
        <ExerciseCheckbox initialDone={exerciseDone} />
      </div>

      <p className="text-xs font-semibold text-slate-500 text-center py-3 border-t border-slate-100">
        Complete 3 of 4 to earn a trophy.
      </p>
    </div>
  );
}

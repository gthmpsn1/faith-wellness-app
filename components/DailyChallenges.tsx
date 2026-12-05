import Image from "next/image";
import { WaterTracker } from "./WaterTracker";
import { WeighInRow } from "./WeighInRow";
import { DevotionCheckbox } from "./DevotionCheckbox";

/**
 * "Today's Challenges" — a sunrise-over-hills header photo with the title
 * + instruction over it, above a checklist of rows: Water, Weight and
 * Devotion. Completing all three earns the daily trophy. (Exercise lives
 * on the Weekly Challenges card instead — it's a weekly target, not a
 * daily one.)
 */
export function DailyChallenges({
  waterCount,
  weighedInToday,
  lastWeightLb,
  devotionDone,
}: {
  waterCount: number;
  weighedInToday: boolean;
  lastWeightLb: number | null;
  devotionDone: boolean;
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
      </div>

      <p className="text-xs font-semibold text-slate-500 text-center py-3 border-t border-slate-100">
        Complete all three to earn a trophy.
      </p>
    </div>
  );
}

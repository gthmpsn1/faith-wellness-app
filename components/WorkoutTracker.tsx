"use client";

import { useState, useTransition } from "react";
import { setWorkoutTaps } from "@/app/actions/habits";
import { AppIcon } from "./AppIcon";

/**
 * 3 dumbbell icons, per WEEK (not daily) — honor system, no minutes or
 * workout type recorded. Same fill/undo tap gesture as water. All 3 lit
 * earns the weekly workout trophy (trophy display itself is a later,
 * Leaderboards-phase feature).
 */
export function WorkoutTracker({ initialTaps }: { initialTaps: number }) {
  const [taps, setTaps] = useState(initialTaps);
  const [isPending, startTransition] = useTransition();

  function tap(index: number) {
    const target = index < taps ? index : index + 1;
    setTaps(target);
    startTransition(async () => {
      await setWorkoutTaps(target);
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm text-slate-700 flex items-center gap-1.5">
          <AppIcon name="exercise" size={16} />
          Exercise (30 min)
        </h3>
        <span className="text-xs text-slate-500">
          {taps}/3{taps === 3 ? " 🏆" : ""}
        </span>
      </div>
      <div className="flex gap-3">
        {[0, 1, 2].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(i)}
            disabled={isPending}
            aria-label={`${i < taps ? "Undo" : "Log"} workout ${i + 1}`}
            className={`flex-1 aspect-square rounded-2xl flex items-center justify-center border-2 transition ${
              i < taps ? "bg-orange-100 border-orange-400" : "bg-white border-slate-200"
            }`}
          >
            <AppIcon name="exercise" size={28} className={i < taps ? "" : "opacity-25 grayscale"} />
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500 mt-2">3 workouts are required this week.</p>
    </div>
  );
}

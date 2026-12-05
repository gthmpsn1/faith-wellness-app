"use client";

import { useEffect, useState, useTransition } from "react";
import { setWorkoutTaps } from "@/app/actions/habits";
import { WeeklyProgressRow } from "./WeeklyProgressRow";

/**
 * Exercise, per WEEK (not daily) — honor system, no minutes or workout
 * type recorded. Tapping the row adds one workout (0→1→2→3→0…); all 3
 * contributes toward the weekly trophy.
 */
export function WorkoutTracker({ initialTaps }: { initialTaps: number }) {
  const [taps, setTaps] = useState(initialTaps);
  const [isPending, startTransition] = useTransition();

  // Re-sync if this component stays mounted across a week rollover (tab
  // left open) — otherwise last week's taps would never clear on their
  // own even though the server computes them fresh per week.
  useEffect(() => {
    setTaps(initialTaps);
  }, [initialTaps]);

  function tap() {
    const next = taps >= 3 ? 0 : taps + 1;
    setTaps(next);
    startTransition(async () => {
      await setWorkoutTaps(next);
    });
  }

  return (
    <WeeklyProgressRow
      icon="exercise"
      title="Exercise"
      subtitle="Tap to log a workout."
      total={3}
      filled={taps}
      onTap={isPending ? undefined : tap}
    />
  );
}

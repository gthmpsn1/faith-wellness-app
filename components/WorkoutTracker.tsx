"use client";

import { useState, useTransition } from "react";
import { setWorkoutTaps } from "@/app/actions/habits";
import { ChallengeRow } from "./ChallengeRow";

/**
 * Tapping the row adds one workout, per WEEK (not daily) — honor system,
 * no minutes or workout type recorded (0→1→2→3→0…). All 3 earns the
 * weekly workout trophy.
 */
export function WorkoutTracker({ initialTaps }: { initialTaps: number }) {
  const [taps, setTaps] = useState(initialTaps);
  const [isPending, startTransition] = useTransition();

  function tap() {
    const next = taps >= 3 ? 0 : taps + 1;
    setTaps(next);
    startTransition(async () => {
      await setWorkoutTaps(next);
    });
  }

  const subtitle =
    taps === 0
      ? "3 workouts this week."
      : taps >= 3
        ? "All 3 workouts logged!"
        : `${taps} of 3 this week — tap for another.`;

  return (
    <ChallengeRow
      icon="exercise"
      title="Exercise"
      subtitle={subtitle}
      done={taps >= 3}
      onTap={isPending ? undefined : tap}
    />
  );
}

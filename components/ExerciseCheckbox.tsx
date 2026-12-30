"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setExerciseDone } from "@/app/actions/habits";
import { ChallengeRow } from "./ChallengeRow";

/**
 * Daily exercise check-off (honor system, no minutes tracked). Feeds the
 * Daily Challenge and fills the Weekly Challenge's exercise days.
 */
export function ExerciseCheckbox({ initialDone }: { initialDone: boolean }) {
  const router = useRouter();
  const [done, setDone] = useState(initialDone);
  const [isPending, startTransition] = useTransition();

  // Re-sync if this component stays mounted across a day rollover (tab
  // left open overnight) — otherwise yesterday's "done" would never
  // clear on its own even though the server computes it fresh daily.
  useEffect(() => {
    setDone(initialDone);
  }, [initialDone]);

  function toggle() {
    const next = !done;
    setDone(next);
    startTransition(async () => {
      await setExerciseDone(next);
      router.refresh();
    });
  }

  return (
    <ChallengeRow
      icon="exercise"
      title="Exercise"
      subtitle="Get a 30-minute workout in today"
      done={done}
      onTap={isPending ? undefined : toggle}
    />
  );
}

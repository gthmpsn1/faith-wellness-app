"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setWaterCount } from "@/app/actions/habits";
import { ChallengeRow } from "./ChallengeRow";

/**
 * Tapping the row adds one bottle (0→1→2→3→4→0…). All 4 marks the
 * day's Water challenge done. Resets daily. Refreshes the page's server
 * data on each save so the Weekly Challenges card's Water progress
 * updates live, without a manual reload.
 */
export function WaterTracker({ initialCount }: { initialCount: number }) {
  const router = useRouter();
  const [count, setCount] = useState(initialCount);
  const [isPending, startTransition] = useTransition();

  function tap() {
    const next = count >= 4 ? 0 : count + 1;
    setCount(next);
    startTransition(async () => {
      await setWaterCount(next);
      router.refresh();
    });
  }

  const subtitle =
    count === 0
      ? "4 bottles today."
      : count >= 4
        ? "All 4 bottles logged!"
        : `${count} of 4 bottles — tap for another.`;

  return (
    <ChallengeRow
      icon="water"
      title="Water"
      subtitle={subtitle}
      done={count >= 4}
      progress={count / 4}
      onTap={isPending ? undefined : tap}
    />
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setDevotionDone } from "@/app/actions/habits";
import { ChallengeRow } from "./ChallengeRow";

/**
 * Single daily check-off: tapping the row toggles "I did my devotion
 * today." Resets daily. Refreshes the page's server data on each save so
 * the Weekly Challenges card's Devotion progress updates live.
 */
export function DevotionCheckbox({ initialDone }: { initialDone: boolean }) {
  const router = useRouter();
  const [done, setDone] = useState(initialDone);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !done;
    setDone(next);
    startTransition(async () => {
      await setDevotionDone(next);
      router.refresh();
    });
  }

  return (
    <ChallengeRow
      icon="devotion-bible"
      title="Devotion"
      subtitle="Complete today's devotion."
      done={done}
      onTap={isPending ? undefined : toggle}
    />
  );
}

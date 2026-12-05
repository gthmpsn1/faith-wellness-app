"use client";

import { useState, useTransition } from "react";
import { setDevotionDone } from "@/app/actions/habits";
import { AppIcon } from "./AppIcon";

/** Single daily check-off: "I did my devotion today." Resets daily. */
export function DevotionCheckbox({ initialDone }: { initialDone: boolean }) {
  const [done, setDone] = useState(initialDone);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !done;
    setDone(next);
    startTransition(async () => {
      await setDevotionDone(next);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      className={`w-full flex items-center gap-3 rounded-2xl border p-4 text-left shadow-sm transition ${
        done ? "bg-green-100 border-green-400" : "bg-white border-slate-200"
      }`}
    >
      <AppIcon name={done ? "completed" : "devotion-bible"} size={28} />
      <span className="font-semibold text-slate-700">
        {done ? "Devotion done today" : "I did my devotion today"}
      </span>
    </button>
  );
}

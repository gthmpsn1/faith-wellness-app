"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setGoals } from "@/app/actions/weighin";

const PACE_OPTIONS = [0.5, 1, 1.5, 2];

/** Goal weight, weekly pace, and height (for BMI) — each settable independently. */
export function GoalsForm({
  initialGoalWeightLb,
  initialWeeklyPaceLb,
  initialHeightIn,
}: {
  initialGoalWeightLb: number | null;
  initialWeeklyPaceLb: number | null;
  initialHeightIn: number | null;
}) {
  const router = useRouter();
  const [goalWeight, setGoalWeight] = useState(
    initialGoalWeightLb != null ? String(initialGoalWeightLb) : ""
  );
  const [pace, setPace] = useState(initialWeeklyPaceLb != null ? String(initialWeeklyPaceLb) : "1");
  const [height, setHeight] = useState(initialHeightIn != null ? String(initialHeightIn) : "");
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function save() {
    setError(null);
    setSaved(false);
    const goalWeightLb = goalWeight ? parseFloat(goalWeight) : null;
    const weeklyPaceLb = pace ? parseFloat(pace) : null;
    const heightIn = height ? parseFloat(height) : null;

    startTransition(async () => {
      const result = await setGoals({ goalWeightLb, weeklyPaceLb, heightIn });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 space-y-3">
      <h3 className="font-semibold text-sm text-slate-700">Goals &amp; body stats</h3>

      <label className="block text-xs text-slate-500">
        Goal weight (lbs)
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          value={goalWeight}
          onChange={(e) => setGoalWeight(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-800"
        />
      </label>

      <label className="block text-xs text-slate-500">
        Weekly pace
        <select
          value={pace}
          onChange={(e) => setPace(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-800"
        >
          {PACE_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p} lb/week
            </option>
          ))}
        </select>
      </label>

      <label className="block text-xs text-slate-500">
        Height (inches)
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          value={height}
          onChange={(e) => setHeight(e.target.value)}
          placeholder="Used to calculate BMI"
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-800"
        />
      </label>

      <button
        type="button"
        onClick={save}
        disabled={isPending}
        className="w-full rounded-full bg-green-600 text-white font-semibold px-4 py-2 text-sm hover:bg-green-700 transition disabled:opacity-60"
      >
        {isPending ? "Saving…" : saved ? "Saved ✓" : "Save"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

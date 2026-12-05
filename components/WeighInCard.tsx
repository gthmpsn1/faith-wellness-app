"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { logWeighIn } from "@/app/actions/weighin";
import { formatWeight } from "@/lib/format";
import { AppIcon } from "./AppIcon";
import { ChallengeStatus } from "./ChallengeStatus";

/**
 * Quick weigh-in entry. Collapses to a read-only display once logged for
 * the day (with an Edit link to correct it); shows an instant celebration
 * banner when the save crosses a new 1%-lost milestone.
 */
export function WeighInCard({
  weighedInToday,
  lastWeightLb,
}: {
  weighedInToday: boolean;
  lastWeightLb: number | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(!weighedInToday);
  const [weight, setWeight] = useState(lastWeightLb != null ? String(lastWeightLb) : "");
  const [savedWeight, setSavedWeight] = useState<number | null>(weighedInToday ? lastWeightLb : null);
  const [showWaist, setShowWaist] = useState(false);
  const [waist, setWaist] = useState("");
  const [isPending, startTransition] = useTransition();
  const [celebration, setCelebration] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  function save() {
    const weightLb = parseFloat(weight);
    if (!weightLb || weightLb < 50 || weightLb > 600) {
      setError("Enter a weight between 50 and 600 lbs.");
      return;
    }
    const waistIn = showWaist && waist ? parseFloat(waist) : undefined;
    setError(null);
    startTransition(async () => {
      const result = await logWeighIn({ weightLb, waistIn });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSavedWeight(result.data.weightLb);
      setEditing(false);
      if (result.data.newMilestones.length > 0) {
        setCelebration(result.data.newMilestones);
      }
      router.refresh();
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm text-slate-700 flex items-center gap-1.5">
          <AppIcon name="weight-scale" size={16} />
          Weight
        </h3>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-xs text-slate-500 underline"
          >
            Edit
          </button>
        )}
      </div>

      {editing ? (
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="Weight (lbs)"
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-base"
          />
          <button
            type="button"
            onClick={save}
            disabled={isPending}
            className="rounded-full bg-green-600 text-white font-semibold px-4 py-2 text-sm hover:bg-green-700 transition disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save"}
          </button>
        </div>
      ) : null}

      {editing && !showWaist && (
        <button
          type="button"
          onClick={() => setShowWaist(true)}
          className="text-xs text-slate-500 underline mt-2"
        >
          + Add waist measurement
        </button>
      )}
      {editing && showWaist && (
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          value={waist}
          onChange={(e) => setWaist(e.target.value)}
          placeholder="Waist (inches)"
          className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-base"
        />
      )}

      {!editing && (
        <p className="text-5xl font-extrabold text-slate-900 tracking-tight">
          {savedWeight != null ? formatWeight(savedWeight) : "--"} lbs
        </p>
      )}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}

      <ChallengeStatus done={!editing && savedWeight != null} />

      {celebration.length > 0 && (
        <div className="mt-3 rounded-xl bg-yellow-100 border border-yellow-300 p-3 text-center">
          <p className="font-bold text-yellow-800">
            {celebration.length > 1
              ? `🎉 You just hit ${celebration[0]}%–${celebration[celebration.length - 1]}% lost!`
              : `🎉 You just hit ${celebration[0]}% lost!`}
          </p>
        </div>
      )}
    </div>
  );
}

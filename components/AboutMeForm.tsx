"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setAboutMe } from "@/app/actions/weighin";

const PACE_OPTIONS = [0.5, 1, 1.5, 2, 2.5, 3];
const inputClass = "mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-800 bg-white";

/** "About me" — name, weights, height, age, sex and weekly pace. Height + weight give BMI. */
export function AboutMeForm({
  initial,
}: {
  initial: {
    displayName: string;
    startingWeightLb: number | null;
    startDate: string | null;
    updatedAt: string | null;
    goalWeightLb: number | null;
    heightIn: number | null;
    age: number | null;
    sex: "male" | "female" | null;
    weeklyPaceLb: number | null;
  };
}) {
  const router = useRouter();
  const str = (v: number | null) => (v != null ? String(v) : "");
  const [name, setName] = useState(initial.displayName);
  const [start, setStart] = useState(str(initial.startingWeightLb));
  const [goal, setGoal] = useState(str(initial.goalWeightLb));
  const [feet, setFeet] = useState(initial.heightIn ? String(Math.floor(initial.heightIn / 12)) : "");
  const [inches, setInches] = useState(initial.heightIn ? String(Math.round(initial.heightIn % 12)) : "");
  const [age, setAge] = useState(str(initial.age));
  const [sex, setSex] = useState<string>(initial.sex ?? "");
  const [pace, setPace] = useState(initial.weeklyPaceLb != null ? String(initial.weeklyPaceLb) : "");
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function save() {
    setError(null);
    setSaved(false);
    const heightIn = feet ? Number(feet) * 12 + (inches ? Number(inches) : 0) : null;
    startTransition(async () => {
      const result = await setAboutMe({
        displayName: name,
        startingWeightLb: start ? parseFloat(start) : null,
        goalWeightLb: goal ? parseFloat(goal) : null,
        heightIn,
        age: age ? parseInt(age, 10) : null,
        sex: sex === "male" || sex === "female" ? sex : null,
        weeklyPaceLb: pace ? parseFloat(pace) : null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-bold text-base text-slate-800">About me</h3>
        {initial.updatedAt && (
          <span className="text-[11px] text-slate-400">
            Last updated{" "}
            {new Intl.DateTimeFormat("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "America/Los_Angeles",
            }).format(new Date(initial.updatedAt))}
          </span>
        )}
      </div>

      <label className="block text-xs text-slate-500">
        Name (what you want to be called)
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs text-slate-500">
          Starting weight (lbs)
          <input type="number" inputMode="decimal" step="0.1" value={start} onChange={(e) => setStart(e.target.value)} className={inputClass} />
        </label>
        <label className="block text-xs text-slate-500">
          Goal weight (lbs)
          <input type="number" inputMode="decimal" step="0.1" value={goal} onChange={(e) => setGoal(e.target.value)} className={inputClass} />
        </label>
      </div>

      {initial.startDate && (
        <p className="text-[11px] text-slate-400 -mt-1">
          Starting weight is your first weigh-in, on{" "}
          {new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
            new Date(`${initial.startDate}T00:00:00Z`)
          )}
          .
        </p>
      )}

      <div className="block text-xs text-slate-500">
        Height
        <div className="grid grid-cols-2 gap-3">
          <select value={feet} onChange={(e) => setFeet(e.target.value)} className={inputClass}>
            <option value="">Feet</option>
            {[2, 3, 4, 5, 6, 7].map((f) => (
              <option key={f} value={f}>
                {f} ft
              </option>
            ))}
          </select>
          <select value={inches} onChange={(e) => setInches(e.target.value)} className={inputClass}>
            <option value="">Inches</option>
            {Array.from({ length: 12 }, (_, i) => i).map((i) => (
              <option key={i} value={i}>
                {i} in
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs text-slate-500">
          Age
          <input type="number" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} className={inputClass} />
        </label>
        <label className="block text-xs text-slate-500">
          Sex
          <select value={sex} onChange={(e) => setSex(e.target.value)} className={inputClass}>
            <option value="">Choose</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
      </div>

      <label className="block text-xs text-slate-500">
        Weekly pace (pounds you want to lose each week)
        <select value={pace} onChange={(e) => setPace(e.target.value)} className={inputClass}>
          <option value="">Choose</option>
          {PACE_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p} lb/week
            </option>
          ))}
        </select>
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

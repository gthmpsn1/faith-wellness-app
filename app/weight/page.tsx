import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { getWeightHistory } from "@/app/actions/weighin";
import { calcBmi, calcTargetDate } from "@/lib/weight-math";
import { formatWeight } from "@/lib/format";
import { WeightChart } from "@/components/WeightChart";
import { GoalsForm } from "@/components/GoalsForm";

export const dynamic = "force-dynamic";

export default async function WeightPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  const history = await getWeightHistory();
  const points = history.points;
  const latest = points[points.length - 1];
  const previous = points[points.length - 2];

  const percentLost =
    history.startingWeightLb && latest
      ? Math.max(0, ((history.startingWeightLb - latest.weightLb) / history.startingWeightLb) * 100)
      : 0;

  const targetDate =
    latest && history.goalWeightLb && history.weeklyPaceLb
      ? calcTargetDate(latest.weightLb, history.goalWeightLb, history.weeklyPaceLb)
      : null;

  const latestBmi = latest && history.heightIn ? calcBmi(latest.weightLb, history.heightIn) : null;
  const previousBmi = previous && history.heightIn ? calcBmi(previous.weightLb, history.heightIn) : null;
  const bmiDelta = latestBmi != null && previousBmi != null ? latestBmi - previousBmi : null;

  const waistDelta =
    latest?.waistIn != null && previous?.waistIn != null ? latest.waistIn - previous.waistIn : null;

  return (
    <main className="flex-1 flex flex-col items-center px-6 py-10">
      <div className="w-full max-w-sm">
        <Link
          href="/home"
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900 mb-4"
        >
          ← Home
        </Link>
        <h1 className="text-xl font-bold mb-6">Weight &amp; Goals</h1>

        {!latest ? (
          <p className="text-sm text-slate-500 mb-6">
            Log your first weigh-in on the Home screen to start your chart.
          </p>
        ) : (
          <div className="space-y-5">
            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4">
              <div className="flex items-baseline justify-between mb-3">
                <span className="text-2xl font-bold text-slate-800">{formatWeight(latest.weightLb)} lbs</span>
                {percentLost > 0 && (
                  <span className="text-sm font-semibold text-green-700">
                    {percentLost.toFixed(1)}% lost
                  </span>
                )}
              </div>
              <WeightChart points={points} goalWeightLb={history.goalWeightLb} />
            </div>

            {targetDate && (
              <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 text-center">
                <p className="text-xs text-slate-500">On pace to hit your goal around</p>
                <p className="font-bold text-slate-800">
                  {targetDate.toLocaleDateString(undefined, {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
            )}

            {(latestBmi != null || latest.waistIn != null) && (
              <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 grid grid-cols-2 gap-4 text-center">
                {latestBmi != null && (
                  <div>
                    <p className="text-xs text-slate-500">BMI</p>
                    <p className="font-bold text-slate-800">
                      {latestBmi.toFixed(1)}
                      {bmiDelta != null && (
                        <span
                          className={`text-xs ml-1 ${bmiDelta <= 0 ? "text-green-700" : "text-slate-500"}`}
                        >
                          ({bmiDelta > 0 ? "+" : ""}
                          {bmiDelta.toFixed(1)})
                        </span>
                      )}
                    </p>
                  </div>
                )}
                {latest.waistIn != null && (
                  <div>
                    <p className="text-xs text-slate-500">Waist</p>
                    <p className="font-bold text-slate-800">
                      {latest.waistIn}&quot;
                      {waistDelta != null && (
                        <span
                          className={`text-xs ml-1 ${waistDelta <= 0 ? "text-green-700" : "text-slate-500"}`}
                        >
                          ({waistDelta > 0 ? "+" : ""}
                          {waistDelta.toFixed(1)})
                        </span>
                      )}
                    </p>
                  </div>
                )}
              </div>
            )}

            {history.milestones.length > 0 && (
              <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4">
                <h3 className="font-semibold text-sm text-slate-700 mb-2">Milestones</h3>
                <div className="flex flex-wrap gap-2">
                  {history.milestones.map((m) => (
                    <span
                      key={m.pct}
                      className="inline-flex items-center gap-1 rounded-full bg-yellow-100 border border-yellow-300 px-3 py-1 text-xs font-semibold text-yellow-800"
                    >
                      🏅 {m.pct}%
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-5">
          <GoalsForm
            initialGoalWeightLb={history.goalWeightLb}
            initialWeeklyPaceLb={history.weeklyPaceLb}
            initialHeightIn={history.heightIn}
          />
        </div>
      </div>
    </main>
  );
}

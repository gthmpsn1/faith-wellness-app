import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { getWeightHistory } from "@/app/actions/weighin";
import { calcBmi, calcTargetDate, calcProgressToGoalPct } from "@/lib/weight-math";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { WeightChart } from "@/components/WeightChart";
import { WeightGoalCard } from "@/components/WeightGoalCard";
import { MilestonesCard } from "@/components/MilestonesCard";
import { GoalsForm } from "@/components/GoalsForm";
import { AppIcon } from "@/components/AppIcon";

export const dynamic = "force-dynamic";

function BackChevron() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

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

  const progressPct = latest
    ? calcProgressToGoalPct(history.startingWeightLb, latest.weightLb, history.goalWeightLb)
    : null;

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
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center px-4 pt-5 pb-28">
        <div className="w-full max-w-sm space-y-2.5">
          <div className="flex items-center gap-2">
            <Link href="/home" aria-label="Back" className="text-slate-700 hover:text-slate-900 -ml-1 p-1">
              <BackChevron />
            </Link>
            <h1 className="font-extrabold text-2xl text-slate-900 leading-tight">Weight &amp; Goals</h1>
          </div>

          {!latest ? (
            <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 text-center">
              <p className="text-sm text-slate-600">
                Log your first weigh-in on the Home screen to start your chart.
              </p>
            </div>
          ) : (
            <>
              {/* 1. Weight History — adjustable time frame */}
              <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
                <div className="flex items-baseline justify-between mb-3">
                  <h3 className="font-semibold text-sm text-slate-700 flex items-center gap-1.5">
                    <AppIcon name="weight-history" size={16} />
                    Weight History
                  </h3>
                  {percentLost > 0 && (
                    <span className="text-sm font-semibold text-green-700">
                      {percentLost.toFixed(1)}% lost
                    </span>
                  )}
                </div>
                <WeightChart points={points} goalWeightLb={history.goalWeightLb} />
              </div>

              {/* 2. My Weight Loss Goal */}
              <WeightGoalCard
                progressPct={progressPct}
                lastWeightLb={latest.weightLb}
                goalWeightLb={history.goalWeightLb}
                weeklyPaceLb={history.weeklyPaceLb}
              />

              {/* 3. Milestones — 1% of starting weight per milestone */}
              <MilestonesCard
                startingWeightLb={history.startingWeightLb}
                currentWeightLb={latest.weightLb}
                milestones={history.milestones}
              />

              {targetDate && (
                <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 text-center">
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
                <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 grid grid-cols-2 gap-4 text-center">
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
            </>
          )}

          <GoalsForm
            initialGoalWeightLb={history.goalWeightLb}
            initialWeeklyPaceLb={history.weeklyPaceLb}
            initialHeightIn={history.heightIn}
          />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { getWeightHistory } from "@/app/actions/weighin";
import { calcTargetDate, calcProgressToGoalPct } from "@/lib/weight-math";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { WeightChart } from "@/components/WeightChart";
import { WeightGoalCard } from "@/components/WeightGoalCard";
import { MilestonesCard } from "@/components/MilestonesCard";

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
              {/* 1. My Weight Loss Goal (current weight, goal weight, pace) */}
              <WeightGoalCard
                progressPct={progressPct}
                lastWeightLb={latest.weightLb}
                goalWeightLb={history.goalWeightLb}
                weeklyPaceLb={history.weeklyPaceLb}
              />

              {/* 2. On pace to hit goal */}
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

              {/* 3. Weight History — adjustable time frame */}
              <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
                <div className="flex items-baseline justify-between mb-1.5">
                  <h3 className="font-bold text-base text-slate-800">Weight History</h3>
                  {percentLost > 0 && (
                    <span className="text-sm font-semibold text-green-700">
                      {percentLost.toFixed(1)}% lost
                    </span>
                  )}
                </div>
                <WeightChart points={points} goalWeightLb={history.goalWeightLb} />
              </div>

              {/* 4. Milestones — 1% of starting weight per milestone */}
              <MilestonesCard
                startingWeightLb={history.startingWeightLb}
                currentWeightLb={latest.weightLb}
                milestones={history.milestones}
              />
            </>
          )}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

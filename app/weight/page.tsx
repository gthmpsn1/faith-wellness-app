import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { getWeightHistory } from "@/app/actions/weighin";
import { getDayHistory } from "@/app/actions/history";
import { HistoryCard } from "@/components/HistoryCard";
import { calcTargetDate, calcProgressToGoalPct, calcBmi } from "@/lib/weight-math";
import { todayDateString } from "@/lib/dates";
import { formatWeight } from "@/lib/format";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { TimeChart, type ChartZone } from "@/components/TimeChart";
import { WeightGoalCard } from "@/components/WeightGoalCard";
import { MilestonesCard } from "@/components/MilestonesCard";

export const dynamic = "force-dynamic";

/** Standard adult BMI ranges (CDC). Not used for kids and teens, whose BMI is judged by age and sex. */
const ADULT_BMI_ZONES: ChartZone[] = [
  { from: 0, to: 18.5, color: "#60a5fa", label: "Under 18.5" },
  { from: 18.5, to: 25, color: "#22c55e", label: "18.5 to 24.9" },
  { from: 25, to: 30, color: "#f59e0b", label: "25 to 29.9" },
  { from: 30, to: 100, color: "#ef4444", label: "30 and up" },
];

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

  const [history, days] = await Promise.all([getWeightHistory(), getDayHistory()]);
  const points = history.points;
  const latest = points[points.length - 1];
  const today = todayDateString();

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

  const heightIn = history.heightIn;
  const bmi = latest && heightIn ? calcBmi(latest.weightLb, heightIn) : null;
  const age = profile.age == null ? null : Number(profile.age);
  const showAdultZones = age == null || age >= 20;

  const weightPoints = points.map((p) => ({ date: p.loggedDate, value: p.weightLb }));
  const bmiPoints = heightIn ? points.map((p) => ({ date: p.loggedDate, value: calcBmi(p.weightLb, heightIn) })) : [];

  const paceLine =
    points.length > 0 && history.weeklyPaceLb
      ? {
          startDate: points[0].loggedDate,
          startValue: history.startingWeightLb ?? points[0].weightLb,
          perWeek: history.weeklyPaceLb,
          label: `Your pace (${formatWeight(history.weeklyPaceLb)} lb/week)`,
        }
      : null;

  // BMI moves in a straight line with weight, so the weight pace line maps
  // straight onto a BMI pace line for the same person.
  const bmiPaceLine =
    paceLine && heightIn
      ? {
          startDate: paceLine.startDate,
          startValue: calcBmi(paceLine.startValue, heightIn),
          perWeek: calcBmi(paceLine.perWeek, heightIn),
          label: "Your pace",
        }
      : null;
  const bmiGoal = history.goalWeightLb && heightIn ? calcBmi(history.goalWeightLb, heightIn) : null;

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center px-4 pt-5 pb-28">
        <div className="w-full max-w-sm space-y-2.5">
          <div className="flex items-center gap-2">
            <Link href="/home" aria-label="Back" className="text-slate-700 hover:text-slate-900 -ml-1 p-1">
              <BackChevron />
            </Link>
            <h1 className="font-extrabold text-2xl text-slate-900 leading-tight">Progress</h1>
          </div>

          {!latest ? (
            <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 text-center">
              <p className="text-sm text-slate-600">
                Log your first weigh-in on the Home screen to start your chart.
              </p>
            </div>
          ) : null}
          {!latest && <HistoryCard days={days} today={today} />}
          {latest && (
            <>
              {/* 1. Milestones — 1% of starting weight per milestone */}
              <MilestonesCard
                startingWeightLb={history.startingWeightLb}
                currentWeightLb={latest.weightLb}
              />

              {/* 2. My Weight Loss Goal + goal date */}
              <WeightGoalCard
                progressPct={progressPct}
                lastWeightLb={latest.weightLb}
                bmi={bmi}
                goalWeightLb={history.goalWeightLb}
                weeklyPaceLb={history.weeklyPaceLb}
              />
              {history.startingWeightLb != null && (
                <p className="text-xs text-slate-500 text-center -mt-1">
                  Started at {formatWeight(history.startingWeightLb)} lb on{" "}
                  {new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
                    new Date(`${points[0].loggedDate}T00:00:00Z`)
                  )}
                  . Fix it in History below.
                </p>
              )}
              {targetDate && (
                <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 text-center">
                  <p className="text-xs text-slate-500">At your pace, you&apos;ll reach your goal around</p>
                  <p className="font-bold text-slate-800">
                    {targetDate.toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                      timeZone: "America/Los_Angeles",
                    })}
                  </p>
                </div>
              )}

              {/* 3. Weight History */}
              <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
                <div className="flex items-baseline justify-between mb-1.5">
                  <h3 className="font-bold text-base text-slate-800">Weight History</h3>
                  {percentLost > 0 && (
                    <span className="text-sm font-semibold text-green-700">{percentLost.toFixed(1)}% lost</span>
                  )}
                </div>
                <TimeChart
                  points={weightPoints}
                  today={today}
                  unit="weight"
                  axisLabel="lb"
                  goalValue={history.goalWeightLb}
                  paceLine={paceLine}
                />
              </div>

              {/* 4. BMI History */}
              <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
                <div className="flex items-baseline justify-between mb-1.5">
                  <h3 className="font-bold text-base text-slate-800">BMI History</h3>
                  {bmi != null && <span className="text-sm font-semibold text-slate-700">BMI {bmi.toFixed(1)}</span>}
                </div>
                {heightIn ? (
                  <>
                    <TimeChart
                      points={bmiPoints}
                      today={today}
                      unit="BMI"
                      axisLabel="BMI"
                      paceLine={bmiPaceLine}
                      goalValue={bmiGoal}
                      zones={showAdultZones ? ADULT_BMI_ZONES : []}
                    />
                    {!showAdultZones && (
                      <p className="text-xs text-slate-500 mt-2">
                        For kids and teens, BMI is judged by age and sex, so the adult ranges aren&apos;t shown.
                      </p>
                    )}
                  </>
                ) : (
                  <Link href="/me" className="text-sm font-semibold text-green-700 underline">
                    Add your height in your profile to see your BMI.
                  </Link>
                )}
              </div>
              {/* 5. History — every day logged, editable */}
              <HistoryCard days={days} today={today} />
            </>
          )}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

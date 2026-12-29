import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/profiles";
import { getTodayHabits } from "@/app/actions/habits";
import { getWeightHistory } from "@/app/actions/weighin";
import {
  getHouseholdStats,
  allTimePlace,
  WEEKLY_DAYS_NEEDED,
  WEEKLY_EXERCISE_DAYS_NEEDED,
  MONTHLY_CHALLENGES_NEEDED,
} from "@/lib/stats";
import { calcProgressToGoalPct, calcBmi } from "@/lib/weight-math";
import { timeOfDayGreeting, daysInMonthForDateString } from "@/lib/dates";
import { ordinal } from "@/lib/format";
import { pickDailyVerse, bibleGatewayUrl } from "@/lib/verses";
import { Avatar } from "@/components/Avatar";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { VerseCard } from "@/components/VerseCard";
import { MyTrophies } from "@/components/MyTrophies";
import { WeightGoalCard } from "@/components/WeightGoalCard";
import { DailyChallenges } from "@/components/DailyChallenges";
import { WeeklyChallenges } from "@/components/WeeklyChallenges";
import { MonthlyChallenge } from "@/components/MonthlyChallenge";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  const [habits, history, stats] = await Promise.all([
    getTodayHabits(),
    getWeightHistory(),
    getHouseholdStats(profile.id),
  ]);

  const me = stats.members.find((m) => m.id === profile.id)!;
  const place = allTimePlace(stats, profile.id);
  const showPlace = stats.members.length > 1 && stats.members.some((m) => m.trophies.allTime > 0);

  const lastPoint = history.points[history.points.length - 1];
  const lastWeightLb = lastPoint?.weightLb ?? null;
  const progressPct =
    lastPoint != null
      ? calcProgressToGoalPct(history.startingWeightLb, lastPoint.weightLb, history.goalWeightLb)
      : null;
  const bmi = lastPoint && history.heightIn ? calcBmi(lastPoint.weightLb, history.heightIn) : null;

  const verse = pickDailyVerse();
  const greeting = timeOfDayGreeting();

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center px-4 pt-5 pb-28">
        <div className="w-full max-w-sm space-y-2.5">
          {/* Greeting row */}
          <div className="flex items-center gap-3">
            <Avatar photoUrl={profile.photo_url} displayName={profile.display_name} size={56} />
            <div>
              <p className="text-base text-slate-500 leading-tight">{greeting},</p>
              <p className="font-bold text-3xl text-slate-800 leading-tight">{profile.display_name}</p>
              {showPlace && place != null && (
                <p className="text-xs font-semibold text-green-700 leading-tight mt-0.5">
                  {ordinal(place)} place, all-time trophy leaders
                </p>
              )}
            </div>
          </div>

          {/* Daily verse */}
          <VerseCard text={verse.text} reference={verse.reference} url={bibleGatewayUrl(verse.reference)} />

          <MyTrophies trophies={me.trophies} />

          {/* Progress ring + quick stats, or a first-weigh-in prompt */}
          {lastPoint ? (
            <div id="quick-log">
              <WeightGoalCard
                progressPct={progressPct}
                lastWeightLb={lastWeightLb!}
                bmi={bmi}
                goalWeightLb={history.goalWeightLb}
                weeklyPaceLb={history.weeklyPaceLb}
              />
            </div>
          ) : (
            <div id="quick-log" className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 text-center">
              <p className="text-sm text-slate-600">Log your first weigh-in below to start tracking your progress.</p>
            </div>
          )}

          <DailyChallenges
            waterCount={habits.waterCount}
            weighedInToday={habits.weighedInToday}
            lastWeightLb={lastWeightLb}
            devotionDone={habits.devotionDone}
            exerciseDone={habits.exerciseDone}
          />

          <WeeklyChallenges
            waterDays={me.thisWeek.waterDays}
            weightDays={me.thisWeek.weightDays}
            devotionDays={me.thisWeek.devotionDays}
            exerciseDays={me.thisWeek.exerciseDays}
            dailyTarget={WEEKLY_DAYS_NEEDED}
            exerciseTarget={WEEKLY_EXERCISE_DAYS_NEEDED}
          />

          <MonthlyChallenge
            daysInMonth={daysInMonthForDateString(stats.today)}
            today={Number(stats.today.slice(8, 10))}
            completedDays={me.thisMonthCompletedDays}
            needed={MONTHLY_CHALLENGES_NEEDED}
          />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentProfile } from "@/lib/profiles";
import { getHouseholdStats, type MemberStats } from "@/lib/stats";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { Avatar } from "@/components/Avatar";
import { AppIcon, type AppIconName } from "@/components/AppIcon";
import { formatWeight } from "@/lib/format";

export const dynamic = "force-dynamic";

const PLACE_STYLES = ["bg-yellow-400 text-yellow-950", "bg-slate-300 text-slate-800", "bg-amber-600 text-white"];

type Row = { member: MemberStats; value: number | null; display: string; extra?: ReactNode };

/** One leaderboard: everyone with a value, best first; ties share a place. */
function Board({
  title,
  subtitle,
  icon,
  rows,
  meId,
}: {
  title: string;
  subtitle?: string;
  icon: AppIconName | "medal";
  rows: Row[];
  meId: string;
}) {
  const ranked = rows.filter((r) => r.value != null).sort((a, b) => b.value! - a.value!);
  const unranked = rows.filter((r) => r.value == null);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-4 pt-3 pb-2">
        {icon === "medal" ? (
          <span className="text-3xl leading-none w-10 text-center">🏅</span>
        ) : (
          <AppIcon name={icon} size={40} />
        )}
        <div>
          <h3 className="font-bold text-base text-slate-800 leading-tight">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 leading-tight">{subtitle}</p>}
        </div>
      </div>
      <ol className="divide-y divide-slate-100">
        {ranked.map((r) => {
          const place = 1 + ranked.filter((o) => o.value! > r.value!).length;
          return (
            <li
              key={r.member.id}
              className={`flex items-center gap-3 px-4 py-2 ${r.member.id === meId ? "bg-green-50" : ""}`}
            >
              <span
                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                  PLACE_STYLES[place - 1] ?? "bg-slate-100 text-slate-500"
                }`}
              >
                {place}
              </span>
              <Avatar photoUrl={r.member.photoUrl} displayName={r.member.displayName} size={32} />
              <span className="flex-1 font-semibold text-sm text-slate-800 truncate">{r.member.displayName}</span>
              {r.extra}
              <span className="font-bold text-sm text-slate-900">{r.display}</span>
            </li>
          );
        })}
        {unranked.map((r) => (
          <li key={r.member.id} className="flex items-center gap-3 px-4 py-2 opacity-60">
            <span className="w-6 shrink-0" />
            <Avatar photoUrl={r.member.photoUrl} displayName={r.member.displayName} size={32} />
            <span className="flex-1 text-sm text-slate-600 truncate">{r.member.displayName}</span>
            <span className="text-xs text-slate-500">{r.display}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="font-extrabold text-lg text-slate-900 pt-2">{children}</h2>;
}

const pct = (v: number | null) => (v == null ? "No weigh-ins yet" : `${v.toFixed(1)}%`);

export default async function LeaderboardPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  const stats = await getHouseholdStats(profile.id);
  const members = stats.members;
  const meId = profile.id;

  const count = (pick: (m: MemberStats) => number): Row[] =>
    members.map((m) => ({ member: m, value: pick(m), display: String(pick(m)) }));

  const streak = (pick: (m: MemberStats) => { best: number; current: number }): Row[] =>
    members.map((m) => {
      const s = pick(m);
      return {
        member: m,
        value: s.best,
        display: `${s.best} ${s.best === 1 ? "day" : "days"}`,
        extra:
          s.current > 0 ? (
            <span className="text-xs font-semibold text-orange-600 bg-orange-50 rounded-full px-2 py-0.5">
              🔥 {s.current} now
            </span>
          ) : undefined,
      };
    });

  const percent = (pick: (m: MemberStats) => number | null): Row[] =>
    members.map((m) => ({ member: m, value: pick(m), display: pct(pick(m)) }));

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center px-4 pt-5 pb-28">
        <div className="w-full max-w-sm space-y-2.5">
          <h1 className="font-extrabold text-2xl text-slate-900 leading-tight">Leaderboard</h1>

          <SectionTitle>This month</SectionTitle>
          <Board
            title="Monthly Versus"
            subtitle="Daily Challenges completed this month. Most at month's end wins."
            icon="versus"
            rows={count((m) => m.thisMonthChallenges)}
            meId={meId}
          />
          <Board
            title="Weekly % Lost"
            subtitle="Percent of body weight lost this week so far."
            icon="percent-lost"
            rows={percent((m) => m.weekPctLost)}
            meId={meId}
          />
          <Board
            title="Monthly % Lost"
            subtitle="Percent of body weight lost this month so far."
            icon="percent-lost"
            rows={percent((m) => m.monthPctLost)}
            meId={meId}
          />

          <SectionTitle>Trophies</SectionTitle>
          <Board title="All-Time Trophies" subtitle="Every trophy and milestone." icon="all-time-leader" rows={count((m) => m.trophies.allTime)} meId={meId} />
          <Board title="Daily Trophies" icon="daily-trophy" rows={count((m) => m.trophies.daily)} meId={meId} />
          <Board title="Weekly Trophies" icon="weekly-trophy" rows={count((m) => m.trophies.weekly)} meId={meId} />
          <Board title="Monthly Trophies" icon="monthly-trophy" rows={count((m) => m.trophies.monthly)} meId={meId} />
          <Board title="Versus Wins" subtitle="All head-to-head wins." icon="versus" rows={count((m) => m.trophies.versusTotal)} meId={meId} />
          <Board title="Milestones" subtitle="One for every 1% of starting weight lost." icon="medal" rows={count((m) => m.trophies.milestones)} meId={meId} />

          <SectionTitle>Streaks</SectionTitle>
          <Board title="Water" subtitle="Longest streak of 4/4 days. 🔥 shows a streak going right now." icon="water" rows={streak((m) => m.streaks.water)} meId={meId} />
          <Board title="Devotion" subtitle="Longest streak of devotion days." icon="devotion-bible" rows={streak((m) => m.streaks.devotion)} meId={meId} />
          <Board title="Exercise" subtitle="Longest streak of exercise days." icon="exercise" rows={streak((m) => m.streaks.exercise)} meId={meId} />

          <SectionTitle>Weight loss</SectionTitle>
          <Board title="Total % Lost" subtitle="Since each person's first weigh-in." icon="percent-to-goal" rows={percent((m) => m.overallPctLost)} meId={meId} />
          <Board
            title="Pounds Lost"
            icon="weight-scale"
            rows={members.map((m) => ({
              member: m,
              value: m.lbsLost,
              display: m.lbsLost == null ? "No weigh-ins yet" : `${formatWeight(m.lbsLost)} lb`,
            }))}
            meId={meId}
          />
          <Board
            title="BMI Drop"
            subtitle="How far BMI has come down since the start."
            icon="bmi"
            rows={members.map((m) => ({
              member: m,
              value: m.bmiChange,
              display:
                m.bmiChange == null
                  ? "Height needed"
                  : `${m.bmiChange.toFixed(1)} (now ${m.currentBmi!.toFixed(1)})`,
            }))}
            meId={meId}
          />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

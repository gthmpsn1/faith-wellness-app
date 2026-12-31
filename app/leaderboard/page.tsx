import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentProfile } from "@/lib/profiles";
import { getHouseholdStats, type MemberStats } from "@/lib/stats";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { Avatar } from "@/components/Avatar";
import { AppIcon, type AppIconName } from "@/components/AppIcon";
import Link from "next/link";
import { formatWeight, ordinal } from "@/lib/format";

export const dynamic = "force-dynamic";

const PLACE_STYLES = ["bg-yellow-400 text-yellow-950", "bg-slate-300 text-slate-800", "bg-amber-600 text-white"];

type Row = { member: MemberStats; value: number | null; display: string; extra?: ReactNode };

/** One leaderboard: everyone with a value, best first; ties share a place. */
function Board({
  title,
  subtitle,
  howToWin,
  icon,
  rows,
  meId,
}: {
  title: string;
  subtitle?: string;
  howToWin?: string;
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
          {howToWin && <p className="text-xs text-slate-500 leading-tight mt-0.5">🏆 {howToWin}</p>}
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

type BoardDef = { title: string; subtitle?: string; howToWin?: string; icon: AppIconName | "medal"; rows: Row[] };

function BoardIcon({ icon, size }: { icon: AppIconName | "medal"; size: number }) {
  return icon === "medal" ? (
    <span className="leading-none text-center" style={{ fontSize: size * 0.75, width: size }}>
      🏅
    </span>
  ) : (
    <AppIcon name={icon} size={size} />
  );
}

/**
 * "My stats" — one compact card with just the signed-in person's numbers
 * and their place on every board, laid out to fit one phone screenshot.
 */
function MyStats({ sections, me, today }: { sections: { title: string; boards: BoardDef[] }[]; me: MemberStats; today: string }) {
  const dateLabel = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${today}T00:00:00Z`)
  );
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 bg-green-700 text-white">
        <Avatar photoUrl={me.photoUrl} displayName={me.displayName} size={48} />
        <div>
          <p className="font-extrabold text-lg leading-tight">{me.displayName}</p>
          <p className="text-xs text-green-100 leading-tight">Faith &amp; Wellness Challenge · {dateLabel}</p>
        </div>
      </div>
      {sections.map((section) => (
        <div key={section.title}>
          <p className="px-4 pt-2.5 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">{section.title}</p>
          <ul>
            {section.boards.map((b) => {
              const mine = b.rows.find((r) => r.member.id === me.id)!;
              const ranked = b.rows.filter((r) => r.value != null);
              const place = mine.value == null ? null : 1 + ranked.filter((o) => o.value! > mine.value!).length;
              return (
                <li key={b.title} className="flex items-center gap-2.5 px-4 py-1.5">
                  <BoardIcon icon={b.icon} size={26} />
                  <span className="flex-1 text-sm text-slate-700 truncate">{b.title}</span>
                  <span className="text-sm font-bold text-slate-900">{mine.display}</span>
                  <span
                    className={`w-11 text-center text-[11px] font-bold rounded-full py-0.5 ${
                      place == null ? "text-slate-400" : (PLACE_STYLES[place - 1] ?? "bg-slate-100 text-slate-600")
                    }`}
                  >
                    {place == null ? "–" : ordinal(place)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className="px-4 py-2 text-[11px] text-slate-400 border-t border-slate-100 mt-1">
        Place is out of {sections[0]?.boards[0]?.rows.length ?? 0} family members.
      </p>
    </div>
  );
}

const TABS = [
  { key: "me", label: "My stats" },
  { key: "current", label: "Current challenges" },
  { key: "streaks", label: "Streaks" },
  { key: "alltime", label: "All-time" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");
  const { tab: tabParam } = await searchParams;
  const active: TabKey = TABS.some((t) => t.key === tabParam) ? (tabParam as TabKey) : "me";

  const stats = await getHouseholdStats(profile.id);
  const members = stats.members;
  const meId = profile.id;
  const me = members.find((m) => m.id === meId)!;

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

  const challenges: BoardDef[] = [
    {
      title: "Monthly Versus",
      subtitle: "Daily Challenges completed this month.",
      howToWin: "Most daily challenges at month's end wins a trophy",
      icon: "versus",
      rows: count((m) => m.thisMonthChallenges),
    },
    {
      title: "Weekly % Lost",
      subtitle: "Percent of body weight lost this week so far.",
      howToWin: "Most percent loss at the end of the week wins a trophy",
      icon: "percent-lost",
      rows: percent((m) => m.weekPctLost),
    },
    {
      title: "Monthly % Lost",
      subtitle: "Percent of body weight lost this month so far.",
      howToWin: "Most percent loss at month's end wins a trophy",
      icon: "percent-lost",
      rows: percent((m) => m.monthPctLost),
    },
  ];

  const allTimeLoss: BoardDef = {
    title: "All-Time % Lost",
    subtitle: "Since each person's first weigh-in.",
    icon: "percent-to-goal",
    rows: percent((m) => m.overallPctLost),
  };

  const trophies: BoardDef[] = [
    { title: "All-Time Trophies", subtitle: "Every trophy and milestone.", icon: "all-time-leader", rows: count((m) => m.trophies.allTime) },
    { title: "Daily Trophies", icon: "daily-trophy", rows: count((m) => m.trophies.daily) },
    { title: "Weekly Trophies", icon: "weekly-trophy", rows: count((m) => m.trophies.weekly) },
    { title: "Monthly Trophies", icon: "monthly-trophy", rows: count((m) => m.trophies.monthly) },
    { title: "Versus Wins", subtitle: "All head-to-head wins.", icon: "versus", rows: count((m) => m.trophies.versusTotal) },
    { title: "Milestones", subtitle: "One for every 1% of starting weight lost.", icon: "medal", rows: count((m) => m.trophies.milestones) },
  ];

  const streaks: BoardDef[] = [
    { title: "Weigh-in", subtitle: "Longest streak of days with a weigh-in. 🔥 shows a streak going right now.", icon: "weight-scale", rows: streak((m) => m.streaks.weighIn) },
    { title: "Water", subtitle: "Longest streak of 4/4 days.", icon: "water", rows: streak((m) => m.streaks.water) },
    { title: "Devotion", subtitle: "Longest streak of devotion days.", icon: "devotion-bible", rows: streak((m) => m.streaks.devotion) },
    { title: "Exercise", subtitle: "Longest streak of exercise days.", icon: "exercise", rows: streak((m) => m.streaks.exercise) },
  ];

  // Pounds lost and BMI drop show only on the person's own My stats card,
  // never on a board everyone can see (others could work out the weight).
  const privateBoards: BoardDef[] = [
    {
      title: "Pounds Lost",
      icon: "weight-scale",
      rows: members.map((m) => ({
        member: m,
        value: m.lbsLost,
        display: m.lbsLost == null ? "No weigh-ins yet" : `${formatWeight(m.lbsLost)} lb`,
      })),
    },
    {
      title: "BMI Drop",
      icon: "bmi",
      rows: members.map((m) => ({
        member: m,
        value: m.bmiChange,
        display: m.bmiChange == null ? "Height needed" : `${m.bmiChange.toFixed(1)} (now ${m.currentBmi!.toFixed(1)})`,
      })),
    },
  ];

  const mySections: { title: string; boards: BoardDef[] }[] = [
    { title: "Active group challenges", boards: challenges },
    { title: "Weight loss", boards: [allTimeLoss, ...privateBoards] },
    { title: "Streaks", boards: streaks },
    { title: "Trophies", boards: trophies },
  ];

  const boards = (list: BoardDef[]) =>
    list.map((b) => (
      <Board key={b.title} title={b.title} subtitle={b.subtitle} howToWin={b.howToWin} icon={b.icon} rows={b.rows} meId={meId} />
    ));

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center px-4 pt-5 pb-28">
        <div className="w-full max-w-sm space-y-2.5">
          <h1 className="font-extrabold text-2xl text-slate-900 leading-tight">Leaderboard</h1>

          <nav className="grid grid-cols-4 gap-1 rounded-2xl bg-white border border-slate-200 p-1">
            {TABS.map((t) => (
              <Link
                key={t.key}
                href={t.key === "me" ? "/leaderboard" : `/leaderboard?tab=${t.key}`}
                scroll={false}
                className={`flex items-center justify-center text-center rounded-xl px-1 py-1.5 text-[13px] font-semibold leading-tight transition ${
                  active === t.key ? "bg-green-600 text-white" : "text-slate-600"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </nav>

          {active === "me" && <MyStats sections={mySections} me={me} today={stats.today} />}

          {active === "current" && (
            <>
              <SectionTitle>Active group challenges</SectionTitle>
              {boards(challenges)}
            </>
          )}

          {active === "streaks" && (
            <>
              <SectionTitle>Streaks</SectionTitle>
              {boards(streaks)}
            </>
          )}

          {active === "alltime" && (
            <>
              <SectionTitle>All-time</SectionTitle>
              {boards([allTimeLoss])}
              <SectionTitle>Trophies</SectionTitle>
              {boards(trophies)}
            </>
          )}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

import { sql } from "@/lib/db";
import { ensureSchema } from "@/lib/ensure-schema";
import {
  todayDateString,
  weekStartDateString,
  addDaysToDateString,
  monthStartDateString,
  daysInMonthForDateString,
  toDateString,
} from "@/lib/dates";
import { calcBmi } from "@/lib/weight-math";
import type { Sex } from "@/lib/types";

/**
 * Every trophy, streak and leaderboard number in the app, computed live
 * from the raw logs for the whole household in one pass. Nothing here is
 * stored — change a rule below and every screen follows.
 *
 * RULES
 * Daily Challenge (4 items): water 4/4, a weigh-in, devotion, exercise.
 *   Completing any 3 of the 4 on the same day = a completed Daily
 *   Challenge and 1 daily trophy.
 * Weekly trophy: in one Mon-Sun week, water on 5 days, a weigh-in on 5
 *   days, devotion on 5 days and exercise on 3 days (each counted on its
 *   own, not necessarily the same days). Fills in automatically from the
 *   Daily Challenge.
 * Monthly trophy: 20 completed Daily Challenges in one calendar month
 *   (against yourself, not a race).
 * Milestones: 1 per 1% of starting weight lost, judged by the latest
 *   weigh-in. Gain weight back and the milestones above your current %
 *   drop off (and out of All-Time) until you lose it again.
 * Versus (head-to-head, ties share the win, only finished periods count):
 *   - Monthly Versus: most completed Daily Challenges in a month.
 *   - Weekly % Loss: biggest % of body weight lost in a week.
 *   - Monthly % Loss: biggest % of body weight lost in a month.
 * All-Time = milestones + daily + weekly + monthly + every versus win.
 */

export const DAILY_ITEMS_NEEDED = 3; // of 4
export const WEEKLY_DAYS_NEEDED = 5; // water / weight / devotion
export const WEEKLY_EXERCISE_DAYS_NEEDED = 3;
export const MONTHLY_CHALLENGES_NEEDED = 20;

export type TrophySummary = {
  milestones: number;
  daily: number;
  weekly: number;
  monthly: number;
  versusMonthly: number;
  versusWeeklyPct: number;
  versusMonthlyPct: number;
  versusTotal: number;
  allTime: number;
};

export type Streak = { best: number; current: number };

export type MemberStats = {
  id: string;
  displayName: string;
  photoUrl: string;
  trophies: TrophySummary;
  streaks: { water: Streak; weighIn: Streak; devotion: Streak; exercise: Streak };
  thisWeek: { waterDays: number; weightDays: number; devotionDays: number; exerciseDays: number };
  thisMonthChallenges: number;
  thisMonthCompletedDays: number[]; // day-of-month numbers
  weekPctLost: number | null;
  monthPctLost: number | null;
  overallPctLost: number | null;
  lbsLost: number | null;
  currentBmi: number | null;
  bmiChange: number | null; // starting BMI minus current BMI (positive = down)
};

export type HouseholdStats = {
  today: string;
  members: MemberStats[];
};

type Raw = {
  id: string;
  displayName: string;
  photoUrl: string;
  startingWeightLb: number | null;
  heightIn: number | null;
  age: number | null;
  sex: Sex | null;
  water: Set<string>;
  devotion: Set<string>;
  exercise: Set<string>;
  weighIns: { date: string; weightLb: number }[]; // oldest first
  weighInDates: Set<string>;
  legacyTaps: Map<string, number>; // week_start -> old weekly workout taps
  milestones: number;
  dailyWins: Set<string>;
};

const num = (v: unknown): number | null => (v == null ? null : Number(v));
const monthKey = (d: string) => d.slice(0, 7);

/** Percent of body weight lost from the start to the end of a period. */
function pctLostInPeriod(
  weighIns: { date: string; weightLb: number }[],
  periodStart: string,
  periodEndExclusive: string
): number | null {
  let before: number | null = null;
  let firstIn: number | null = null;
  let lastIn: number | null = null;
  for (const w of weighIns) {
    if (w.date < periodStart) before = w.weightLb;
    else if (w.date < periodEndExclusive) {
      if (firstIn == null) firstIn = w.weightLb;
      lastIn = w.weightLb;
    }
  }
  const start = before ?? firstIn;
  if (start == null || lastIn == null || start <= 0) return null;
  return ((start - lastIn) / start) * 100;
}

function streakFor(dates: Set<string>, today: string): Streak {
  const sorted = [...dates].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev != null && addDaysToDateString(prev, 1) === d ? run + 1 : 1;
    if (run > best) best = run;
    prev = d;
  }
  // Current: today counts if done; if not done yet today, count through yesterday.
  let cursor = dates.has(today) ? today : addDaysToDateString(today, -1);
  let current = 0;
  while (dates.has(cursor)) {
    current++;
    cursor = addDaysToDateString(cursor, -1);
  }
  return { best, current };
}

function exerciseDaysInWeek(r: Raw, weekStart: string): number {
  let days = 0;
  for (let i = 0; i < 7; i++) if (r.exercise.has(addDaysToDateString(weekStart, i))) days++;
  // Before exercise moved into the Daily Challenge it was a weekly tap
  // counter; keep any old weeks' taps counting.
  return Math.max(days, r.legacyTaps.get(weekStart) ?? 0);
}

/** Awards a win to everyone tied for the top value (> 0) in each period. */
function awardTopPerPeriod(
  periods: string[],
  members: Raw[],
  valueFor: (r: Raw, period: string) => number | null,
  into: Map<string, number>
) {
  for (const period of periods) {
    let max = 0;
    const values = new Map<string, number>();
    for (const r of members) {
      const v = valueFor(r, period);
      if (v == null) continue;
      const rounded = Math.round(v * 100) / 100; // ties within 0.01 share
      values.set(r.id, rounded);
      if (rounded > max) max = rounded;
    }
    if (max <= 0) continue;
    for (const [id, v] of values) if (v === max) into.set(id, (into.get(id) ?? 0) + 1);
  }
}

export async function getHouseholdStats(profileId: string): Promise<HouseholdStats> {
  await ensureSchema();
  const householdRows = await sql`select household_id from profiles where id = ${profileId}`;
  const householdId = householdRows[0]?.household_id as string | undefined;
  if (!householdId) throw new Error("Profile not found.");

  const [profileRows, habitRows, weighInRows, tapRows] = await Promise.all([
    sql`
      select id, display_name, photo_url, starting_weight_lb, height_in, age, sex
      from profiles where household_id = ${householdId} order by created_at asc
    `,
    sql`
      select h.profile_id::text as pid, h.log_date::text as d, h.water_count, h.devotion_done, h.exercise_done
      from daily_habit_logs h join profiles p on p.id = h.profile_id
      where p.household_id = ${householdId}
    `,
    sql`
      select w.profile_id::text as pid, w.logged_date::text as d, w.weight_lb
      from weigh_ins w join profiles p on p.id = w.profile_id
      where p.household_id = ${householdId}
      order by w.logged_date asc
    `,
    sql`
      select t.profile_id::text as pid, t.week_start::text as w, t.taps
      from workout_taps t join profiles p on p.id = t.profile_id
      where p.household_id = ${householdId}
    `,
  ]);

  const today = todayDateString();
  const raws = new Map<string, Raw>();
  for (const p of profileRows) {
    raws.set(p.id as string, {
      id: p.id as string,
      displayName: p.display_name as string,
      photoUrl: p.photo_url as string,
      startingWeightLb: num(p.starting_weight_lb),
      heightIn: num(p.height_in),
      age: num(p.age),
      sex: (p.sex as Sex | null) ?? null,
      water: new Set(),
      devotion: new Set(),
      exercise: new Set(),
      weighIns: [],
      weighInDates: new Set(),
      legacyTaps: new Map(),
      milestones: 0,
      dailyWins: new Set(),
    });
  }

  for (const h of habitRows) {
    const r = raws.get(h.pid as string);
    if (!r) continue;
    const d = toDateString(h.d);
    if (Number(h.water_count) >= 4) r.water.add(d);
    if (h.devotion_done === true) r.devotion.add(d);
    if (h.exercise_done === true) r.exercise.add(d);
  }
  for (const w of weighInRows) {
    const r = raws.get(w.pid as string);
    if (!r) continue;
    const d = toDateString(w.d);
    r.weighIns.push({ date: d, weightLb: Number(w.weight_lb) });
    r.weighInDates.add(d);
  }
  for (const t of tapRows) raws.get(t.pid as string)?.legacyTaps.set(toDateString(t.w), Number(t.taps));
  for (const r of raws.values()) {
    const first = r.weighIns[0];
    const last = r.weighIns[r.weighIns.length - 1];
    if (first) r.startingWeightLb = first.weightLb; // start = earliest weigh-in
    if (first && last && first.weightLb > 0) {
      r.milestones = Math.max(0, Math.floor(((first.weightLb - last.weightLb) / first.weightLb) * 100));
    }
  }

  // Completed Daily Challenges (3 of 4 on the same day).
  for (const r of raws.values()) {
    const days = new Set([...r.water, ...r.devotion, ...r.exercise, ...r.weighInDates]);
    for (const d of days) {
      const items =
        (r.water.has(d) ? 1 : 0) +
        (r.devotion.has(d) ? 1 : 0) +
        (r.exercise.has(d) ? 1 : 0) +
        (r.weighInDates.has(d) ? 1 : 0);
      if (items >= DAILY_ITEMS_NEEDED) r.dailyWins.add(d);
    }
  }

  const members = [...raws.values()];
  const currentWeek = weekStartDateString(today);
  const currentMonth = monthKey(today);

  // Every week/month anyone in the household has any data for.
  const allDates = new Set<string>();
  for (const r of members) {
    for (const d of r.water) allDates.add(d);
    for (const d of r.devotion) allDates.add(d);
    for (const d of r.exercise) allDates.add(d);
    for (const d of r.weighInDates) allDates.add(d);
    for (const w of r.legacyTaps.keys()) allDates.add(w);
  }
  const weeks = [...new Set([...allDates].map(weekStartDateString))].sort();
  const months = [...new Set([...allDates].map(monthKey))].sort();
  const finishedWeeks = weeks.filter((w) => w < currentWeek);
  const finishedMonths = months.filter((m) => m < currentMonth);

  const monthBounds = (m: string) => {
    const start = `${m}-01`;
    return [start, addDaysToDateString(start, daysInMonthForDateString(start))] as const;
  };

  // Head-to-head wins.
  const versusMonthly = new Map<string, number>();
  const versusWeeklyPct = new Map<string, number>();
  const versusMonthlyPct = new Map<string, number>();
  awardTopPerPeriod(
    finishedMonths,
    members,
    (r, m) => [...r.dailyWins].filter((d) => monthKey(d) === m).length,
    versusMonthly
  );
  awardTopPerPeriod(
    finishedWeeks,
    members,
    (r, w) => pctLostInPeriod(r.weighIns, w, addDaysToDateString(w, 7)),
    versusWeeklyPct
  );
  awardTopPerPeriod(
    finishedMonths,
    members,
    (r, m) => pctLostInPeriod(r.weighIns, ...monthBounds(m)),
    versusMonthlyPct
  );

  const [monthStart, monthEnd] = monthBounds(currentMonth);
  const monthStartStr = monthStartDateString(today);

  const result: MemberStats[] = members.map((r) => {
    // Weekly trophies (any week, including this one once it's earned).
    let weekly = 0;
    for (const w of weeks) {
      let water = 0;
      let weight = 0;
      let devotion = 0;
      for (let i = 0; i < 7; i++) {
        const d = addDaysToDateString(w, i);
        if (r.water.has(d)) water++;
        if (r.weighInDates.has(d)) weight++;
        if (r.devotion.has(d)) devotion++;
      }
      if (
        water >= WEEKLY_DAYS_NEEDED &&
        weight >= WEEKLY_DAYS_NEEDED &&
        devotion >= WEEKLY_DAYS_NEEDED &&
        exerciseDaysInWeek(r, w) >= WEEKLY_EXERCISE_DAYS_NEEDED
      ) {
        weekly++;
      }
    }

    // Monthly trophies (20 completed Daily Challenges in a month).
    const winsByMonth = new Map<string, number>();
    for (const d of r.dailyWins) winsByMonth.set(monthKey(d), (winsByMonth.get(monthKey(d)) ?? 0) + 1);
    let monthly = 0;
    for (const n of winsByMonth.values()) if (n >= MONTHLY_CHALLENGES_NEEDED) monthly++;

    const vm = versusMonthly.get(r.id) ?? 0;
    const vw = versusWeeklyPct.get(r.id) ?? 0;
    const vmp = versusMonthlyPct.get(r.id) ?? 0;
    const versusTotal = vm + vw + vmp;
    const daily = r.dailyWins.size;

    // This week, for the Weekly Challenge card.
    let waterDays = 0;
    let weightDays = 0;
    let devotionDays = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDaysToDateString(currentWeek, i);
      if (r.water.has(d)) waterDays++;
      if (r.weighInDates.has(d)) weightDays++;
      if (r.devotion.has(d)) devotionDays++;
    }

    const thisMonthCompletedDays = [...r.dailyWins]
      .filter((d) => d >= monthStartStr && monthKey(d) === currentMonth)
      .map((d) => Number(d.slice(8, 10)))
      .sort((a, b) => a - b);

    const latest = r.weighIns[r.weighIns.length - 1];
    const start = r.startingWeightLb;
    const overallPctLost = latest && start ? ((start - latest.weightLb) / start) * 100 : null;
    const lbsLost = latest && start ? start - latest.weightLb : null;
    const currentBmi = latest && r.heightIn ? calcBmi(latest.weightLb, r.heightIn) : null;
    const startBmi = start && r.heightIn ? calcBmi(start, r.heightIn) : null;

    return {
      id: r.id,
      displayName: r.displayName,
      photoUrl: r.photoUrl,
      trophies: {
        milestones: r.milestones,
        daily,
        weekly,
        monthly,
        versusMonthly: vm,
        versusWeeklyPct: vw,
        versusMonthlyPct: vmp,
        versusTotal,
        allTime: r.milestones + daily + weekly + monthly + versusTotal,
      },
      streaks: {
        water: streakFor(r.water, today),
        weighIn: streakFor(r.weighInDates, today),
        devotion: streakFor(r.devotion, today),
        exercise: streakFor(r.exercise, today),
      },
      thisWeek: { waterDays, weightDays, devotionDays, exerciseDays: exerciseDaysInWeek(r, currentWeek) },
      thisMonthChallenges: thisMonthCompletedDays.length,
      thisMonthCompletedDays,
      weekPctLost: pctLostInPeriod(r.weighIns, currentWeek, addDaysToDateString(currentWeek, 7)),
      monthPctLost: pctLostInPeriod(r.weighIns, monthStart, monthEnd),
      overallPctLost,
      lbsLost,
      currentBmi,
      bmiChange: currentBmi != null && startBmi != null ? startBmi - currentBmi : null,
    };
  });

  return { today, members: result };
}

/** 1-based place by all-time trophies; ties share a place. */
export function allTimePlace(stats: HouseholdStats, profileId: string): number | null {
  const me = stats.members.find((m) => m.id === profileId);
  if (!me) return null;
  return 1 + stats.members.filter((m) => m.trophies.allTime > me.trophies.allTime).length;
}

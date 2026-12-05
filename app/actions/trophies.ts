"use server";

import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import {
  todayDateString,
  weekStartDateString,
  addDaysToDateString,
  monthStartDateString,
  daysInMonthForDateString,
} from "@/lib/dates";

export type TrophyCounts = {
  daily: number;
  weekly: number;
  monthly: number;
};

async function requireProfileId(): Promise<string> {
  const profileId = await getSessionProfileId();
  if (!profileId) throw new Error("Not signed in.");
  return profileId;
}

function monthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // "YYYY-MM"
}

/** How many days (out of 7) each of Water/Weight/Devotion needs to hit, per week, for the weekly trophy. */
const WEEKLY_DAILY_TARGET = 5;
/** How many workout taps (per week) are needed for the weekly trophy. */
const WEEKLY_WORKOUT_TARGET = 3;

/**
 * Trophy rules (all computed live — nothing is separately stored):
 *
 * - Daily win: water fully logged (4/4), devotion done, and a weigh-in,
 *   all on the SAME calendar day.
 * - Weekly win: Water, Weight and Devotion each hit on at least 5 of the
 *   week's 7 days — independently, not necessarily the same 5 days — AND
 *   that week's workout taps are complete (3/3). So someone can earn the
 *   weekly trophy even in a week where they never landed a daily trophy,
 *   as long as each category separately reaches 5 days.
 * - Monthly win: for each fully-elapsed month, every household member's
 *   daily-win days that month are counted; whoever has the MOST wins that
 *   month earns the monthly trophy — a 1st-place race, not a personal
 *   target. Ties for 1st all earn it. Each month stands on its own (no
 *   carryover of a win, or of a near-miss, into the next month).
 *
 * Each tier only ever looks at fully-finished periods — the week/month
 * in progress right now doesn't count yet, so these are honest "wins
 * banked so far" totals rather than live-ticking progress. For
 * in-progress-week UI (check-slots on the Weekly Challenges card), see
 * getWeeklyProgress() below instead.
 */
export async function getTrophyCounts(): Promise<TrophyCounts> {
  const profileId = await requireProfileId();

  const [habitRows, weighInRows, workoutRows] = await Promise.all([
    sql`select log_date::text as d, water_count, devotion_done from daily_habit_logs where profile_id = ${profileId}`,
    sql`select logged_date::text as d from weigh_ins where profile_id = ${profileId}`,
    sql`select week_start::text as w, taps from workout_taps where profile_id = ${profileId}`,
  ]);

  const weighInDates = new Set(weighInRows.map((r) => r.d as string));

  const dailyWin = new Set<string>(); // all three the same day (the daily trophy)
  const waterWin = new Set<string>(); // water fully logged (4/4) that day
  const devotionWin = new Set<string>(); // devotion done that day

  for (const r of habitRows) {
    const d = r.d as string;
    const waterDone = (r.water_count as number) === 4;
    const devotionDone = r.devotion_done === true;
    if (waterDone) waterWin.add(d);
    if (devotionDone) devotionWin.add(d);
    if (waterDone && devotionDone && weighInDates.has(d)) dailyWin.add(d);
  }

  const workoutTapsByWeek = new Map<string, number>();
  for (const r of workoutRows) {
    workoutTapsByWeek.set(r.w as string, r.taps as number);
  }

  const today = todayDateString();
  const currentWeekStart = weekStartDateString(today);

  const candidateWeeks = new Set<string>();
  for (const r of habitRows) candidateWeeks.add(weekStartDateString(r.d as string));
  for (const r of weighInRows) candidateWeeks.add(weekStartDateString(r.d as string));
  for (const r of workoutRows) candidateWeeks.add(r.w as string);

  const weeklyWin = new Set<string>();
  for (const weekStart of candidateWeeks) {
    if (weekStart >= currentWeekStart) continue; // week still in progress

    let waterDays = 0;
    let weightDays = 0;
    let devotionDays = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDaysToDateString(weekStart, i);
      if (waterWin.has(d)) waterDays++;
      if (weighInDates.has(d)) weightDays++;
      if (devotionWin.has(d)) devotionDays++;
    }

    const workoutTaps = workoutTapsByWeek.get(weekStart) ?? 0;
    if (
      waterDays >= WEEKLY_DAILY_TARGET &&
      weightDays >= WEEKLY_DAILY_TARGET &&
      devotionDays >= WEEKLY_DAILY_TARGET &&
      workoutTaps === WEEKLY_WORKOUT_TARGET
    ) {
      weeklyWin.add(weekStart);
    }
  }

  const monthly = await countMonthlyFirstPlaceWins(profileId, today);

  return { daily: dailyWin.size, weekly: weeklyWin.size, monthly };
}

/**
 * Daily-win dates (water 4/4 + devotion + a weigh-in, same day) for every
 * profile in the given profile's household, keyed by profile id. Powers
 * the monthly "1st place" race — nothing else needs this household-wide
 * view, since Daily/Weekly trophies are each person's own.
 */
async function getHouseholdDailyWinsByProfile(profileId: string): Promise<Map<string, Set<string>>> {
  const householdRows = await sql`select household_id from profiles where id = ${profileId}`;
  const householdId = householdRows[0]?.household_id as string | undefined;
  if (!householdId) return new Map();

  const [habitRows, weighInRows] = await Promise.all([
    sql`
      select h.profile_id::text as pid, h.log_date::text as d, h.water_count, h.devotion_done
      from daily_habit_logs h
      join profiles p on p.id = h.profile_id
      where p.household_id = ${householdId}
    `,
    sql`
      select w.profile_id::text as pid, w.logged_date::text as d
      from weigh_ins w
      join profiles p on p.id = w.profile_id
      where p.household_id = ${householdId}
    `,
  ]);

  const waterWinByProfile = new Map<string, Set<string>>();
  const devotionWinByProfile = new Map<string, Set<string>>();
  for (const r of habitRows) {
    const pid = r.pid as string;
    const d = r.d as string;
    if ((r.water_count as number) === 4) {
      if (!waterWinByProfile.has(pid)) waterWinByProfile.set(pid, new Set());
      waterWinByProfile.get(pid)!.add(d);
    }
    if (r.devotion_done === true) {
      if (!devotionWinByProfile.has(pid)) devotionWinByProfile.set(pid, new Set());
      devotionWinByProfile.get(pid)!.add(d);
    }
  }

  const weighInDatesByProfile = new Map<string, Set<string>>();
  for (const r of weighInRows) {
    const pid = r.pid as string;
    const d = r.d as string;
    if (!weighInDatesByProfile.has(pid)) weighInDatesByProfile.set(pid, new Set());
    weighInDatesByProfile.get(pid)!.add(d);
  }

  const allProfileIds = new Set<string>([
    ...waterWinByProfile.keys(),
    ...devotionWinByProfile.keys(),
    ...weighInDatesByProfile.keys(),
  ]);

  const dailyWinByProfile = new Map<string, Set<string>>();
  for (const pid of allProfileIds) {
    const water = waterWinByProfile.get(pid) ?? new Set<string>();
    const devotion = devotionWinByProfile.get(pid) ?? new Set<string>();
    const weighIn = weighInDatesByProfile.get(pid) ?? new Set<string>();
    const wins = new Set<string>();
    for (const d of water) {
      if (devotion.has(d) && weighIn.has(d)) wins.add(d);
    }
    dailyWinByProfile.set(pid, wins);
  }

  return dailyWinByProfile;
}

/**
 * For each fully-elapsed month any household member has data for, counts
 * daily wins per profile within that month and awards a monthly win to
 * this profile only if it's tied for the most (1st place, ties included).
 * A month nobody won anything in (max count 0) awards nobody.
 */
async function countMonthlyFirstPlaceWins(profileId: string, today: string): Promise<number> {
  const dailyWinByProfile = await getHouseholdDailyWinsByProfile(profileId);
  const currentMonth = monthKey(today);

  const monthsSeen = new Set<string>();
  for (const wins of dailyWinByProfile.values()) {
    for (const d of wins) monthsSeen.add(monthKey(d));
  }

  let monthly = 0;
  for (const month of monthsSeen) {
    if (month >= currentMonth) continue; // month still in progress — no early credit

    let maxCount = 0;
    let myCount = 0;
    for (const [pid, wins] of dailyWinByProfile) {
      let count = 0;
      for (const d of wins) if (monthKey(d) === month) count++;
      if (count > maxCount) maxCount = count;
      if (pid === profileId) myCount = count;
    }

    if (maxCount > 0 && myCount === maxCount) monthly++;
  }

  return monthly;
}

export type WeeklyProgress = {
  waterDays: number; // 0-7, days THIS week (so far) water hit 4/4
  weightDays: number; // 0-7, days THIS week a weigh-in was logged
  devotionDays: number; // 0-7, days THIS week devotion was done
  dailyTarget: number; // WEEKLY_DAILY_TARGET — applies to water/weight/devotion
  workoutTaps: number; // 0-3, this week
  workoutTarget: number; // WEEKLY_WORKOUT_TARGET
};

/**
 * Live progress for the CURRENT (in-progress) week — unlike getTrophyCounts
 * above, this doesn't wait for the week to finish, and tracks Water/Weight/
 * Devotion independently (not as a combined daily win). Powers the
 * check-slot rows on the Weekly Challenges card.
 */
export async function getWeeklyProgress(): Promise<WeeklyProgress> {
  const profileId = await requireProfileId();
  const today = todayDateString();
  const weekStart = weekStartDateString(today);
  const weekEndExclusive = addDaysToDateString(weekStart, 7);

  const [habitRows, weighInRows, workoutRows] = await Promise.all([
    sql`
      select log_date::text as d, water_count, devotion_done from daily_habit_logs
      where profile_id = ${profileId} and log_date >= ${weekStart} and log_date < ${weekEndExclusive}
    `,
    sql`
      select logged_date::text as d from weigh_ins
      where profile_id = ${profileId} and logged_date >= ${weekStart} and logged_date < ${weekEndExclusive}
    `,
    sql`select taps from workout_taps where profile_id = ${profileId} and week_start = ${weekStart}`,
  ]);

  let waterDays = 0;
  let devotionDays = 0;
  for (const r of habitRows) {
    if ((r.water_count as number) === 4) waterDays++;
    if (r.devotion_done === true) devotionDays++;
  }
  const weightDays = weighInRows.length; // unique(profile_id, logged_date) — at most one row per day

  return {
    waterDays,
    weightDays,
    devotionDays,
    dailyTarget: WEEKLY_DAILY_TARGET,
    workoutTaps: (workoutRows[0]?.taps as number | undefined) ?? 0,
    workoutTarget: WEEKLY_WORKOUT_TARGET,
  };
}

export type MonthlyProgress = {
  daysInMonth: number; // 28-31
  today: number; // day-of-month today, 1-based
  completedDays: number[]; // day-of-month numbers this month the Daily Challenge was completed
};

/**
 * This profile's own Daily Challenge completions for the CURRENT (in-
 * progress) calendar month, as day-of-month numbers — powers the numbered-
 * circle calendar on the Monthly Challenge card. Who's in 1st place for the
 * month (the actual trophy race) isn't resolved until the month is over —
 * see getTrophyCounts — this is just this person's own progress so far.
 */
export async function getMonthlyProgress(): Promise<MonthlyProgress> {
  const profileId = await requireProfileId();
  const today = todayDateString();
  const monthStart = monthStartDateString(today);
  const daysInMonth = daysInMonthForDateString(today);
  const monthEndExclusive = addDaysToDateString(monthStart, daysInMonth);

  const [habitRows, weighInRows] = await Promise.all([
    sql`
      select log_date::text as d, water_count, devotion_done from daily_habit_logs
      where profile_id = ${profileId} and log_date >= ${monthStart} and log_date < ${monthEndExclusive}
    `,
    sql`
      select logged_date::text as d from weigh_ins
      where profile_id = ${profileId} and logged_date >= ${monthStart} and logged_date < ${monthEndExclusive}
    `,
  ]);

  const weighInDates = new Set(weighInRows.map((r) => r.d as string));
  const waterDone = new Set<string>();
  const devotionDone = new Set<string>();
  for (const r of habitRows) {
    if ((r.water_count as number) === 4) waterDone.add(r.d as string);
    if (r.devotion_done === true) devotionDone.add(r.d as string);
  }

  const completedDays: number[] = [];
  for (let i = 0; i < daysInMonth; i++) {
    const d = addDaysToDateString(monthStart, i);
    if (waterDone.has(d) && devotionDone.has(d) && weighInDates.has(d)) {
      completedDays.push(i + 1);
    }
  }

  return {
    daysInMonth,
    today: Number(today.slice(8, 10)),
    completedDays,
  };
}

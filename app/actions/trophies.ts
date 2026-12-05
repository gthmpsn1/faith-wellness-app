"use server";

import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import { todayDateString, weekStartDateString, addDaysToDateString } from "@/lib/dates";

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

/** How many of the week's 7 days need to be a daily win to earn the weekly trophy. */
const WEEKLY_DAILY_TARGET = 5;
/** How many workout taps (per week) are needed to earn the weekly trophy. */
const WEEKLY_WORKOUT_TARGET = 3;

/**
 * Trophy rules (all computed live — nothing is separately stored):
 *
 * - Daily win: water fully logged (4/4), devotion done, and a weigh-in,
 *   all on the same calendar day.
 * - Weekly win: at least 5 of the week's 7 days are a daily win, AND
 *   that week's workout taps are complete (3/3).
 * - Monthly win: every week that starts within a fully-elapsed month is
 *   a weekly win.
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

  const dailyWin = new Set<string>();
  for (const r of habitRows) {
    const d = r.d as string;
    if ((r.water_count as number) === 4 && r.devotion_done === true && weighInDates.has(d)) {
      dailyWin.add(d);
    }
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
    let winDays = 0;
    for (let i = 0; i < 7; i++) {
      if (dailyWin.has(addDaysToDateString(weekStart, i))) winDays++;
    }
    if (winDays >= WEEKLY_DAILY_TARGET && workoutTapsByWeek.get(weekStart) === WEEKLY_WORKOUT_TARGET) {
      weeklyWin.add(weekStart);
    }
  }

  const currentMonth = monthKey(today);
  const weeksByMonth = new Map<string, string[]>();
  for (const weekStart of candidateWeeks) {
    const m = monthKey(weekStart);
    if (!weeksByMonth.has(m)) weeksByMonth.set(m, []);
    weeksByMonth.get(m)!.push(weekStart);
  }

  let monthly = 0;
  for (const [month, weeks] of weeksByMonth) {
    if (month >= currentMonth) continue; // month still in progress
    if (weeks.length > 0 && weeks.every((w) => weeklyWin.has(w))) monthly++;
  }

  return { daily: dailyWin.size, weekly: weeklyWin.size, monthly };
}

export type WeeklyProgress = {
  dailyCompleteDays: number; // 0-7, how many days THIS week (so far) hit the daily win
  dailyTarget: number; // WEEKLY_DAILY_TARGET
  workoutTaps: number; // 0-3, this week
  workoutTarget: number; // WEEKLY_WORKOUT_TARGET
};

/**
 * Live progress for the CURRENT (in-progress) week — unlike getTrophyCounts
 * above, this doesn't wait for the week to finish. Powers the check-slot
 * rows on the Weekly Challenges card.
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

  const weighInDates = new Set(weighInRows.map((r) => r.d as string));
  let dailyCompleteDays = 0;
  for (const r of habitRows) {
    const d = r.d as string;
    if ((r.water_count as number) === 4 && r.devotion_done === true && weighInDates.has(d)) {
      dailyCompleteDays++;
    }
  }

  return {
    dailyCompleteDays,
    dailyTarget: WEEKLY_DAILY_TARGET,
    workoutTaps: (workoutRows[0]?.taps as number | undefined) ?? 0,
    workoutTarget: WEEKLY_WORKOUT_TARGET,
  };
}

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

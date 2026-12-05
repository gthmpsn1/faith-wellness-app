"use server";

import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import { todayDateString, weekStartDateString } from "@/lib/dates";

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

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function monthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // "YYYY-MM"
}

/**
 * Trophy rules (all computed live — nothing is separately stored):
 *
 * - Daily win: water fully logged (4/4), devotion done, and a weigh-in,
 *   all on the same calendar day.
 * - Weekly win: every day of a fully-elapsed week (Mon-Sun) is a daily
 *   win, AND that week's workout taps are complete (3/3).
 * - Monthly win: every week that starts within a fully-elapsed month is
 *   a weekly win.
 *
 * Each tier only ever looks at fully-finished periods — the week/month
 * in progress right now doesn't count yet, so these are honest "wins
 * banked so far" totals rather than live-ticking progress.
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
    let allDaysWin = true;
    for (let i = 0; i < 7; i++) {
      if (!dailyWin.has(addDays(weekStart, i))) {
        allDaysWin = false;
        break;
      }
    }
    if (allDaysWin && workoutTapsByWeek.get(weekStart) === 3) {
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

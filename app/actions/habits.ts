"use server";

import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import { todayDateString, weekStartDateString } from "@/lib/dates";
import type { ActionResult } from "./profile";

export type TodayHabits = {
  waterCount: number; // 0-4, resets daily
  devotionDone: boolean; // resets daily
  weighedInToday: boolean;
  workoutTaps: number; // 0-3, resets weekly (honor system — no minutes tracked)
};

async function requireProfileId(): Promise<string> {
  const profileId = await getSessionProfileId();
  if (!profileId) throw new Error("Not signed in.");
  return profileId;
}

/** Today's habit state (water, devotion, weigh-in) plus this week's workout taps. */
export async function getTodayHabits(): Promise<TodayHabits> {
  const profileId = await requireProfileId();
  const today = todayDateString();
  const weekStart = weekStartDateString(today);

  const [dailyRows, weighInRows, workoutRows] = await Promise.all([
    sql`
      select water_count, devotion_done from daily_habit_logs
      where profile_id = ${profileId} and log_date = ${today}
    `,
    sql`
      select 1 from weigh_ins where profile_id = ${profileId} and logged_date = ${today}
    `,
    sql`
      select taps from workout_taps where profile_id = ${profileId} and week_start = ${weekStart}
    `,
  ]);

  const daily = dailyRows[0] as { water_count: number; devotion_done: boolean } | undefined;

  return {
    waterCount: daily?.water_count ?? 0,
    devotionDone: daily?.devotion_done ?? false,
    weighedInToday: weighInRows.length > 0,
    workoutTaps: (workoutRows[0]?.taps as number | undefined) ?? 0,
  };
}

/**
 * Sets today's water-bottle count directly (0-4). Tapping an unfilled
 * bottle fills up to it; tapping an already-filled one empties back down
 * to it — so the UI can both log a finished bottle and undo a mis-tap
 * with the same gesture.
 */
export async function setWaterCount(count: number): Promise<ActionResult<{ waterCount: number }>> {
  const profileId = await requireProfileId();
  const clamped = Math.max(0, Math.min(4, Math.round(count)));
  const today = todayDateString();

  await sql`
    insert into daily_habit_logs (profile_id, log_date, water_count)
    values (${profileId}, ${today}, ${clamped})
    on conflict (profile_id, log_date)
    do update set water_count = excluded.water_count
  `;

  return { ok: true, data: { waterCount: clamped } };
}

/** Toggles today's single devotion check-off. */
export async function setDevotionDone(done: boolean): Promise<ActionResult<{ devotionDone: boolean }>> {
  const profileId = await requireProfileId();
  const today = todayDateString();

  await sql`
    insert into daily_habit_logs (profile_id, log_date, devotion_done)
    values (${profileId}, ${today}, ${done})
    on conflict (profile_id, log_date)
    do update set devotion_done = excluded.devotion_done
  `;

  return { ok: true, data: { devotionDone: done } };
}

/**
 * Sets this week's workout-dumbbell tap count directly (0-3) — honor
 * system, no minutes or workout type recorded. Same fill/undo gesture
 * as water. All 3 lit by week's end earns the weekly workout trophy
 * (trophy display itself lands in the Leaderboards phase).
 */
export async function setWorkoutTaps(count: number): Promise<ActionResult<{ workoutTaps: number }>> {
  const profileId = await requireProfileId();
  const clamped = Math.max(0, Math.min(3, Math.round(count)));
  const weekStart = weekStartDateString(todayDateString());

  await sql`
    insert into workout_taps (profile_id, week_start, taps)
    values (${profileId}, ${weekStart}, ${clamped})
    on conflict (profile_id, week_start)
    do update set taps = excluded.taps
  `;

  return { ok: true, data: { workoutTaps: clamped } };
}

/**
 * Current daily streak: consecutive days with at least some activity
 * logged (water, devotion, or a weigh-in — workout taps are weekly, not
 * daily, so they don't factor into a day-by-day streak). Today not
 * having anything logged yet doesn't break the streak; it just means
 * the streak is counted through yesterday until today's entry lands.
 */
export async function getCurrentStreak(): Promise<number> {
  const profileId = await requireProfileId();

  const rows = await sql`
    select d from (
      select log_date::text as d from daily_habit_logs
      where profile_id = ${profileId} and (water_count > 0 or devotion_done = true)
      union
      select logged_date::text as d from weigh_ins
      where profile_id = ${profileId}
    ) activity
  `;
  const activeDates = new Set(rows.map((r) => r.d as string));

  const today = todayDateString();
  const cursor = new Date(`${today}T00:00:00Z`);
  if (!activeDates.has(today)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  while (activeDates.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

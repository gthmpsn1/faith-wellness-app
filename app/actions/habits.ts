"use server";

import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import { todayDateString } from "@/lib/dates";
import { ensureSchema } from "@/lib/ensure-schema";
import type { ActionResult } from "./profile";

export type TodayHabits = {
  waterCount: number; // 0-4, resets daily
  devotionDone: boolean; // resets daily
  weighedInToday: boolean;
  exerciseDone: boolean; // resets daily (honor system — no minutes tracked)
};

async function requireProfileId(): Promise<string> {
  const profileId = await getSessionProfileId();
  if (!profileId) throw new Error("Not signed in.");
  return profileId;
}

/** Today's Daily Challenge state: water, weigh-in, devotion, exercise. */
export async function getTodayHabits(): Promise<TodayHabits> {
  const profileId = await requireProfileId();
  await ensureSchema();
  const today = todayDateString();

  const [dailyRows, weighInRows] = await Promise.all([
    sql`
      select water_count, devotion_done, exercise_done from daily_habit_logs
      where profile_id = ${profileId} and log_date = ${today}
    `,
    sql`
      select 1 from weigh_ins where profile_id = ${profileId} and logged_date = ${today}
    `,
  ]);

  const daily = dailyRows[0] as
    | { water_count: number; devotion_done: boolean; exercise_done: boolean }
    | undefined;

  return {
    waterCount: daily?.water_count ?? 0,
    devotionDone: daily?.devotion_done ?? false,
    weighedInToday: weighInRows.length > 0,
    exerciseDone: daily?.exercise_done ?? false,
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

/** Toggles today's exercise check-off (honor system). */
export async function setExerciseDone(done: boolean): Promise<ActionResult<{ exerciseDone: boolean }>> {
  const profileId = await requireProfileId();
  await ensureSchema();
  const today = todayDateString();

  await sql`
    insert into daily_habit_logs (profile_id, log_date, exercise_done)
    values (${profileId}, ${today}, ${done})
    on conflict (profile_id, log_date)
    do update set exercise_done = excluded.exercise_done
  `;

  return { ok: true, data: { exerciseDone: done } };
}

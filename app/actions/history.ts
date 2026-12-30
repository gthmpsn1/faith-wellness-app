"use server";

import { z } from "zod";
import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import { ensureSchema } from "@/lib/ensure-schema";
import { syncStartingWeight } from "@/lib/weights";
import { todayDateString, toDateString } from "@/lib/dates";
import type { ActionResult } from "./profile";

export type DayRecord = {
  date: string; // YYYY-MM-DD
  weightLb: number | null;
  waterCount: number; // 0-4
  devotionDone: boolean;
  exerciseDone: boolean;
};

async function requireProfileId(): Promise<string> {
  const profileId = await getSessionProfileId();
  if (!profileId) throw new Error("Not signed in.");
  return profileId;
}

/** Every day the signed-in person logged anything, newest first. */
export async function getDayHistory(): Promise<DayRecord[]> {
  const profileId = await requireProfileId();
  await ensureSchema();

  const [habitRows, weighInRows] = await Promise.all([
    sql`
      select log_date, water_count, devotion_done, exercise_done
      from daily_habit_logs where profile_id = ${profileId}
    `,
    sql`select logged_date, weight_lb from weigh_ins where profile_id = ${profileId}`,
  ]);

  const days = new Map<string, DayRecord>();
  const day = (d: string) => {
    if (!days.has(d)) days.set(d, { date: d, weightLb: null, waterCount: 0, devotionDone: false, exerciseDone: false });
    return days.get(d)!;
  };
  for (const h of habitRows) {
    const r = day(toDateString(h.log_date));
    r.waterCount = Number(h.water_count);
    r.devotionDone = h.devotion_done === true;
    r.exerciseDone = h.exercise_done === true;
  }
  for (const w of weighInRows) day(toDateString(w.logged_date)).weightLb = Number(w.weight_lb);

  return [...days.values()]
    .filter((r) => r.weightLb != null || r.waterCount > 0 || r.devotionDone || r.exerciseDone)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

const daySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date."),
  weightLb: z.number().min(50).max(600).nullable(),
  waterCount: z.number().int().min(0).max(4),
  devotionDone: z.boolean(),
  exerciseDone: z.boolean(),
});

/**
 * Saves one day's entries for the signed-in person (today or any past
 * day). A blank weight removes that day's weigh-in. The starting weight
 * follows the earliest weigh-in, so fixing the first one fixes the start.
 */
export async function saveDay(input: unknown): Promise<ActionResult> {
  const parsed = daySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your entries." };
  }
  const { date, weightLb, waterCount, devotionDone, exerciseDone } = parsed.data;
  if (date > todayDateString()) return { ok: false, error: "That date hasn't happened yet." };
  if (date < "2020-01-01") return { ok: false, error: "Pick a more recent date." };

  const profileId = await requireProfileId();
  await ensureSchema();

  await sql`
    insert into daily_habit_logs (profile_id, log_date, water_count, devotion_done, exercise_done)
    values (${profileId}, ${date}, ${waterCount}, ${devotionDone}, ${exerciseDone})
    on conflict (profile_id, log_date)
    do update set water_count = excluded.water_count,
                  devotion_done = excluded.devotion_done,
                  exercise_done = excluded.exercise_done
  `;

  if (weightLb == null) {
    await sql`delete from weigh_ins where profile_id = ${profileId} and logged_date = ${date}`;
  } else {
    await sql`
      insert into weigh_ins (profile_id, weight_lb, logged_date)
      values (${profileId}, ${weightLb}, ${date})
      on conflict (profile_id, logged_date)
      do update set weight_lb = excluded.weight_lb
    `;
  }

  await syncStartingWeight(profileId);
  return { ok: true, data: undefined };
}

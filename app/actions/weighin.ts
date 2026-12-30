"use server";

import { z } from "zod";
import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import { todayDateString, toDateString } from "@/lib/dates";
import { ensureSchema } from "@/lib/ensure-schema";
import { syncStartingWeight } from "@/lib/weights";
import type { ActionResult } from "./profile";

export type WeighInSummary = {
  weightLb: number;
  startingWeightLb: number;
  goalWeightLb: number | null;
  weeklyPaceLb: number | null;
  heightIn: number | null;
  percentLost: number; // 0 if at/above starting weight
};

async function requireProfileId(): Promise<string> {
  const profileId = await getSessionProfileId();
  if (!profileId) throw new Error("Not signed in.");
  return profileId;
}

const weighInSchema = z.object({
  weightLb: z.number().min(50).max(600),
});

/**
 * Logs (or overwrites) today's weigh-in and captures the profile's starting
 * weight the first time anyone logs one. Milestones are NOT awarded here —
 * they're only locked in end-of-day (Pacific midnight) by the
 * lock-milestones cron, once a day's weigh-in is final, so an early save
 * that later gets edited can't hand out a milestone it doesn't deserve.
 */
export async function logWeighIn(input: unknown): Promise<ActionResult<WeighInSummary>> {
  const parsed = weighInSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid weigh-in." };
  }
  const { weightLb } = parsed.data;
  const profileId = await requireProfileId();
  const today = todayDateString();

  const profileRows = await sql`
    select starting_weight_lb, goal_weight_lb, weekly_pace_lb, height_in
    from profiles where id = ${profileId}
  `;
  if (profileRows.length === 0) {
    return { ok: false, error: "Profile not found." };
  }
  let startingWeightLb =
    profileRows[0].starting_weight_lb == null ? null : Number(profileRows[0].starting_weight_lb);
  const { goal_weight_lb: goalWeightLb, weekly_pace_lb: weeklyPaceLb, height_in: heightIn } =
    profileRows[0] as { goal_weight_lb: number | null; weekly_pace_lb: number | null; height_in: number | null };

  await sql`
    insert into weigh_ins (profile_id, weight_lb, logged_date)
    values (${profileId}, ${weightLb}, ${today})
    on conflict (profile_id, logged_date)
    do update set weight_lb = excluded.weight_lb
  `;
  startingWeightLb = (await syncStartingWeight(profileId)) ?? weightLb;

  const percentLost = Math.max(0, ((startingWeightLb - weightLb) / startingWeightLb) * 100);

  return {
    ok: true,
    data: {
      weightLb,
      startingWeightLb,
      goalWeightLb,
      weeklyPaceLb,
      heightIn,
      percentLost,
    },
  };
}

export type WeightHistoryPoint = {
  weightLb: number;
  loggedDate: string;
};

export type WeightHistory = {
  points: WeightHistoryPoint[];
  startingWeightLb: number | null;
  goalWeightLb: number | null;
  weeklyPaceLb: number | null;
  heightIn: number | null;
  milestones: { pct: number; earnedAt: string }[];
};

/** Full weigh-in history (oldest first) plus goals/settings, for the Weight & Goals screen. */
export async function getWeightHistory(): Promise<WeightHistory> {
  const profileId = await requireProfileId();

  const [pointRows, profileRows, milestoneRows] = await Promise.all([
    sql`
      select weight_lb, logged_date from weigh_ins
      where profile_id = ${profileId}
      order by logged_date asc
    `,
    sql`
      select starting_weight_lb, goal_weight_lb, weekly_pace_lb, height_in
      from profiles where id = ${profileId}
    `,
    sql`
      select milestone_pct, earned_at from milestones_earned
      where profile_id = ${profileId}
      order by milestone_pct asc
    `,
  ]);

  const profile = profileRows[0] as
    | { starting_weight_lb: number | null; goal_weight_lb: number | null; weekly_pace_lb: number | null; height_in: number | null }
    | undefined;

  const firstWeight = pointRows[0] ? Number(pointRows[0].weight_lb) : null;
  const storedStart = profile?.starting_weight_lb == null ? null : Number(profile.starting_weight_lb);
  if (firstWeight !== storedStart) await syncStartingWeight(profileId);

  return {
    points: pointRows.map((r) => ({
      weightLb: Number(r.weight_lb),
      loggedDate: toDateString(r.logged_date),
    })),
    startingWeightLb: firstWeight,
    goalWeightLb: profile?.goal_weight_lb == null ? null : Number(profile.goal_weight_lb),
    weeklyPaceLb: profile?.weekly_pace_lb == null ? null : Number(profile.weekly_pace_lb),
    heightIn: profile?.height_in == null ? null : Number(profile.height_in),
    milestones: milestoneRows.map((r) => ({
      pct: r.milestone_pct as number,
      earnedAt: toDateString(r.earned_at),
    })),
  };
}

const aboutMeSchema = z.object({
  displayName: z.string().trim().min(1, "Name is required").max(60),
  startingWeightLb: z.number().min(50).max(600).nullable(),
  goalWeightLb: z.number().min(50).max(600).nullable(),
  heightIn: z.number().min(24).max(96).nullable(),
  age: z.number().int().min(1).max(120).nullable(),
  sex: z.enum(["male", "female"]).nullable(),
  weeklyPaceLb: z.number().min(0.25).max(5).nullable(),
});

/**
 * Saves the "About me" card on the Me screen. Starting weight is the
 * first weigh-in, so editing it here edits that entry.
 */
export async function setAboutMe(input: unknown): Promise<ActionResult> {
  const parsed = aboutMeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your entries." };
  }
  const { displayName, startingWeightLb, goalWeightLb, heightIn, age, sex, weeklyPaceLb } = parsed.data;
  const profileId = await requireProfileId();
  await ensureSchema();

  await sql`
    update profiles
    set display_name = ${displayName},
        goal_weight_lb = ${goalWeightLb},
        weekly_pace_lb = ${weeklyPaceLb},
        height_in = ${heightIn},
        age = ${age},
        sex = ${sex}
    where id = ${profileId}
  `;

  if (startingWeightLb != null) {
    // The starting weight is the first weigh-in, so changing it here
    // changes that first entry (or logs today's if there isn't one yet).
    const first = await sql`
      select logged_date, weight_lb from weigh_ins where profile_id = ${profileId}
      order by logged_date asc limit 1
    `;
    if (first.length === 0) {
      const logged = await logWeighIn({ weightLb: startingWeightLb });
      if (!logged.ok) return logged;
    } else if (Math.abs(Number(first[0].weight_lb) - startingWeightLb) >= 0.05) {
      await sql`
        update weigh_ins set weight_lb = ${startingWeightLb}
        where profile_id = ${profileId} and logged_date = ${first[0].logged_date}
      `;
      await syncStartingWeight(profileId);
    }
  }

  return { ok: true, data: undefined };
}

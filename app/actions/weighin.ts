"use server";

import { z } from "zod";
import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import { todayDateString, toDateString } from "@/lib/dates";
import type { ActionResult } from "./profile";

export type WeighInSummary = {
  weightLb: number;
  waistIn: number | null;
  startingWeightLb: number;
  goalWeightLb: number | null;
  weeklyPaceLb: number | null;
  heightIn: number | null;
  percentLost: number; // 0 if at/above starting weight
  newMilestones: number[]; // 1%-increment milestones newly earned by this log, if any
};

async function requireProfileId(): Promise<string> {
  const profileId = await getSessionProfileId();
  if (!profileId) throw new Error("Not signed in.");
  return profileId;
}

const weighInSchema = z.object({
  weightLb: z.number().min(50).max(600),
  waistIn: z.number().min(10).max(100).nullable().optional(),
});

/**
 * Logs (or overwrites) today's weigh-in, captures the profile's starting
 * weight the first time anyone logs one, and awards any 1%-body-weight-lost
 * milestones newly crossed. Milestones are never revoked once earned, and
 * a big single-day drop awards every intermediate 1% step, not just the
 * top one.
 */
export async function logWeighIn(input: unknown): Promise<ActionResult<WeighInSummary>> {
  const parsed = weighInSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid weigh-in." };
  }
  const { weightLb, waistIn } = parsed.data;
  const profileId = await requireProfileId();
  const today = todayDateString();

  const profileRows = await sql`
    select starting_weight_lb, goal_weight_lb, weekly_pace_lb, height_in
    from profiles where id = ${profileId}
  `;
  if (profileRows.length === 0) {
    return { ok: false, error: "Profile not found." };
  }
  let { starting_weight_lb: startingWeightLb } = profileRows[0] as { starting_weight_lb: number | null };
  const { goal_weight_lb: goalWeightLb, weekly_pace_lb: weeklyPaceLb, height_in: heightIn } =
    profileRows[0] as { goal_weight_lb: number | null; weekly_pace_lb: number | null; height_in: number | null };

  if (startingWeightLb == null) {
    startingWeightLb = weightLb;
    await sql`update profiles set starting_weight_lb = ${weightLb} where id = ${profileId}`;
  }

  await sql`
    insert into weigh_ins (profile_id, weight_lb, waist_in, logged_date)
    values (${profileId}, ${weightLb}, ${waistIn ?? null}, ${today})
    on conflict (profile_id, logged_date)
    do update set weight_lb = excluded.weight_lb, waist_in = excluded.waist_in
  `;

  const percentLost = Math.max(0, ((startingWeightLb - weightLb) / startingWeightLb) * 100);
  const newPct = Math.floor(percentLost);

  const newMilestones: number[] = [];
  if (newPct >= 1) {
    const maxRows = await sql`
      select coalesce(max(milestone_pct), 0)::int as max_pct
      from milestones_earned where profile_id = ${profileId}
    `;
    const maxEarned = maxRows[0].max_pct as number;

    for (let pct = maxEarned + 1; pct <= newPct; pct++) {
      await sql`
        insert into milestones_earned (profile_id, milestone_pct, weight_lb_at_time)
        values (${profileId}, ${pct}, ${weightLb})
        on conflict (profile_id, milestone_pct) do nothing
      `;
      newMilestones.push(pct);
    }
  }

  return {
    ok: true,
    data: {
      weightLb,
      waistIn: waistIn ?? null,
      startingWeightLb,
      goalWeightLb,
      weeklyPaceLb,
      heightIn,
      percentLost,
      newMilestones,
    },
  };
}

export type WeightHistoryPoint = {
  weightLb: number;
  waistIn: number | null;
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
      select weight_lb, waist_in, logged_date from weigh_ins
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

  return {
    points: pointRows.map((r) => ({
      weightLb: r.weight_lb as number,
      waistIn: r.waist_in as number | null,
      loggedDate: toDateString(r.logged_date),
    })),
    startingWeightLb: profile?.starting_weight_lb ?? null,
    goalWeightLb: profile?.goal_weight_lb ?? null,
    weeklyPaceLb: profile?.weekly_pace_lb ?? null,
    heightIn: profile?.height_in ?? null,
    milestones: milestoneRows.map((r) => ({
      pct: r.milestone_pct as number,
      earnedAt: toDateString(r.earned_at),
    })),
  };
}

export type FamilyRank = { place: number; totalRanked: number } | null;

/**
 * Ranks the current profile against the rest of the household by percent
 * of body weight lost so far (starting_weight_lb vs. most recent weigh-in)
 * — the same metric the milestone system uses. Returns null for a profile
 * that isn't ranked yet (no starting weight / no weigh-in logged).
 */
export async function getFamilyRank(): Promise<FamilyRank> {
  const profileId = await requireProfileId();

  const rows = await sql`
    select p.id,
           p.starting_weight_lb,
           latest.weight_lb as current_weight_lb
    from profiles p
    join profiles me on me.id = ${profileId}
    left join lateral (
      select weight_lb from weigh_ins
      where profile_id = p.id
      order by logged_date desc
      limit 1
    ) latest on true
    where p.household_id = me.household_id
  `;

  const ranked = rows
    .map((r) => {
      const starting = r.starting_weight_lb as number | null;
      const current = r.current_weight_lb as number | null;
      if (starting == null || current == null || starting <= 0) return null;
      const pct = Math.max(0, ((starting - current) / starting) * 100);
      return { id: r.id as string, pct };
    })
    .filter((r): r is { id: string; pct: number } => r !== null)
    .sort((a, b) => b.pct - a.pct);

  const index = ranked.findIndex((r) => r.id === profileId);
  if (index === -1) return null;

  return { place: index + 1, totalRanked: ranked.length };
}

const goalsSchema = z.object({
  goalWeightLb: z.number().min(50).max(600).nullable(),
  weeklyPaceLb: z.number().min(0.25).max(5).nullable(),
  heightIn: z.number().min(36).max(96).nullable(),
});

/** Updates goal weight, target weekly pace, and height (for BMI) — all optional/settable independently. */
export async function setGoals(input: unknown): Promise<ActionResult> {
  const parsed = goalsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid goal settings." };
  }
  const { goalWeightLb, weeklyPaceLb, heightIn } = parsed.data;
  const profileId = await requireProfileId();

  await sql`
    update profiles
    set goal_weight_lb = ${goalWeightLb}, weekly_pace_lb = ${weeklyPaceLb}, height_in = ${heightIn}
    where id = ${profileId}
  `;

  return { ok: true, data: undefined };
}

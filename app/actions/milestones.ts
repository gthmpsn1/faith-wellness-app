"use server";

import { sql } from "@/lib/db";

export type MilestoneAward = { profileId: string; newMilestones: number[] };

/**
 * Awards any newly-crossed 1%-body-weight-lost milestones for every
 * profile's FINAL weigh-in on the given (Pacific calendar) date — meant to
 * run once that day has fully ended, not at save time. Milestones are
 * never revoked once earned, and the insert is ON CONFLICT DO NOTHING, so
 * calling this twice for the same date is harmless.
 */
export async function awardMilestonesForDate(dateString: string): Promise<MilestoneAward[]> {
  const rows = await sql`
    select w.profile_id, w.weight_lb, p.starting_weight_lb
    from weigh_ins w
    join profiles p on p.id = w.profile_id
    where w.logged_date = ${dateString} and p.starting_weight_lb is not null
  `;

  const results: MilestoneAward[] = [];

  for (const row of rows) {
    const profileId = row.profile_id as string;
    const weightLb = Number(row.weight_lb);
    const startingWeightLb = Number(row.starting_weight_lb);
    if (!startingWeightLb || startingWeightLb <= 0) continue;

    const percentLost = Math.max(0, ((startingWeightLb - weightLb) / startingWeightLb) * 100);
    const newPct = Math.floor(percentLost);
    if (newPct < 1) continue;

    const maxRows = await sql`
      select coalesce(max(milestone_pct), 0)::int as max_pct
      from milestones_earned where profile_id = ${profileId}
    `;
    const maxEarned = maxRows[0].max_pct as number;

    const newMilestones: number[] = [];
    for (let pct = maxEarned + 1; pct <= newPct; pct++) {
      await sql`
        insert into milestones_earned (profile_id, milestone_pct, weight_lb_at_time)
        values (${profileId}, ${pct}, ${weightLb})
        on conflict (profile_id, milestone_pct) do nothing
      `;
      newMilestones.push(pct);
    }

    if (newMilestones.length > 0) results.push({ profileId, newMilestones });
  }

  return results;
}

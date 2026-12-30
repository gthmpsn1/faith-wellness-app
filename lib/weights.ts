import { sql } from "@/lib/db";

/**
 * The starting weight is always the earliest logged weigh-in. Keeps the
 * stored starting_weight_lb in step whenever weigh-ins are added, edited
 * or removed (it used to be captured once and never change, so
 * overwriting the very first weigh-in left a stale start behind).
 */
export async function syncStartingWeight(profileId: string): Promise<number | null> {
  const first = await sql`
    select weight_lb from weigh_ins where profile_id = ${profileId}
    order by logged_date asc limit 1
  `;
  const start = first[0] ? Number(first[0].weight_lb) : null;
  await sql`
    update profiles set starting_weight_lb = ${start}
    where id = ${profileId} and starting_weight_lb is distinct from ${start}
  `;
  return start;
}

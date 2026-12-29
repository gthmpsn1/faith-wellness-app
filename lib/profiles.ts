import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import { ensureSchema } from "@/lib/ensure-schema";
import type { PublicProfile } from "@/lib/types";

/** All profiles in the (single, for now) household, for the picker screen. */
export async function listProfiles(): Promise<PublicProfile[]> {
  await ensureSchema();
  const rows = await sql`
    select id, household_id, display_name, photo_url, is_admin,
           goal_weight_lb, weekly_pace_lb, starting_weight_lb, height_in, age, sex, created_at, updated_at
    from profiles
    order by created_at asc
  `;
  return rows as PublicProfile[];
}

export async function getProfile(id: string): Promise<PublicProfile | null> {
  await ensureSchema();
  const rows = await sql`
    select id, household_id, display_name, photo_url, is_admin,
           goal_weight_lb, weekly_pace_lb, starting_weight_lb, height_in, age, sex, created_at, updated_at
    from profiles
    where id = ${id}
  `;
  return (rows[0] as PublicProfile) ?? null;
}

/** The currently-unlocked profile for this request, or null. */
export async function getCurrentProfile(): Promise<PublicProfile | null> {
  const profileId = await getSessionProfileId();
  if (!profileId) return null;
  return getProfile(profileId);
}

/** The one household this (single-family) app serves; creates it on first run. */
export async function getOrCreateHousehold(): Promise<{ id: string; name: string }> {
  const existing = await sql`select id, name from households limit 1`;
  if (existing.length > 0) {
    return existing[0] as { id: string; name: string };
  }
  const created = await sql`
    insert into households (name) values ('Thompson Family') returning id, name
  `;
  return created[0] as { id: string; name: string };
}

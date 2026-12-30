"use server";

import { put, del } from "@vercel/blob";
import bcrypt from "bcryptjs";
import { sql } from "@/lib/db";
import { getSessionProfileId, clearSession } from "@/lib/session";
import type { ActionResult } from "./profile";

async function requireProfileId(): Promise<string> {
  const profileId = await getSessionProfileId();
  if (!profileId) throw new Error("Not signed in.");
  return profileId;
}

/**
 * Wipes the signed-in person's challenge data, as if it's their first
 * day: weigh-ins, daily taps, old weekly workout taps, milestones and the
 * About me info (goal weight, weekly pace, height, age, sex). Trophies
 * are computed from that data, so they go too. Only what's needed to
 * sign in stays: name, photo and PIN. Can't be undone.
 */
export async function resetMyData(confirmText: string): Promise<ActionResult> {
  if (confirmText.trim().toUpperCase() !== "RESET") {
    return { ok: false, error: 'Type RESET to confirm.' };
  }
  const profileId = await requireProfileId();

  await sql`delete from weigh_ins where profile_id = ${profileId}`;
  await sql`delete from daily_habit_logs where profile_id = ${profileId}`;
  await sql`delete from workout_taps where profile_id = ${profileId}`;
  await sql`delete from milestones_earned where profile_id = ${profileId}`;
  await sql`
    update profiles
    set starting_weight_lb = null, goal_weight_lb = null, weekly_pace_lb = null,
        height_in = null, age = null, sex = null
    where id = ${profileId}
  `;

  return { ok: true, data: undefined };
}

/**
 * Removes the signed-in person from the app completely (profile and all
 * their data, plus their photo). The admin can't delete their own
 * account while other family members are still in the app, since
 * someone has to be able to reset PINs. Can't be undone.
 */
export async function deleteMyAccount(confirmText: string): Promise<ActionResult> {
  if (confirmText.trim().toUpperCase() !== "DELETE") {
    return { ok: false, error: 'Type DELETE to confirm.' };
  }
  const profileId = await requireProfileId();

  const rows = await sql`
    select p.is_admin, p.photo_url,
      (select count(*)::int from profiles o where o.household_id = p.household_id and o.id <> p.id) as others
    from profiles p where p.id = ${profileId}
  `;
  if (rows.length === 0) return { ok: false, error: "Profile not found." };
  const { is_admin: isAdmin, photo_url: photoUrl, others } = rows[0] as {
    is_admin: boolean;
    photo_url: string;
    others: number;
  };
  if (isAdmin && others > 0) {
    return {
      ok: false,
      error: "The admin can't delete their account while others are in the app, since the admin resets PINs.",
    };
  }

  await sql`update pin_reset_requests set resolved_by = null where resolved_by = ${profileId}`;
  await sql`delete from profiles where id = ${profileId}`; // cascades to all their data
  try {
    if (photoUrl) await del(photoUrl);
  } catch {
    // The photo is only a leftover file; the account is already gone.
  }
  await clearSession();

  return { ok: true, data: undefined };
}

/** Sets a new 4-digit PIN for the signed-in person (they're already unlocked, so no old PIN needed). */
export async function changeMyPin(newPin: string, confirmPin: string): Promise<ActionResult> {
  if (!/^\d{4}$/.test(newPin)) return { ok: false, error: "PIN must be exactly 4 digits." };
  if (newPin !== confirmPin) return { ok: false, error: "The two PINs don't match." };
  const profileId = await requireProfileId();

  const pinHash = await bcrypt.hash(newPin, 10);
  await sql`update profiles set pin_hash = ${pinHash}, needs_pin_reset = false where id = ${profileId}`;
  return { ok: true, data: undefined };
}

/**
 * Replaces the signed-in person's profile photo. The browser shrinks the
 * picture first (lib/shrink-photo.ts), same as at signup. The old photo
 * is removed from storage after the new one is saved.
 */
export async function changeMyPhoto(formData: FormData): Promise<ActionResult<{ photoUrl: string }>> {
  const profileId = await requireProfileId();
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return { ok: false, error: "Pick a photo first." };
  }
  if (!photo.type.startsWith("image/")) {
    return { ok: false, error: "That file isn't a picture." };
  }
  if (photo.size > 8 * 1024 * 1024) {
    return { ok: false, error: "That photo is too big. Try a smaller one." };
  }

  const old = await sql`select photo_url from profiles where id = ${profileId}`;
  const oldUrl = (old[0]?.photo_url as string | null) ?? null;

  const blob = await put(`profile-photos/${crypto.randomUUID()}-${photo.name}`, photo, {
    access: "public",
    addRandomSuffix: false,
  });
  await sql`update profiles set photo_url = ${blob.url}, updated_at = now() where id = ${profileId}`;

  if (oldUrl && oldUrl !== blob.url) {
    try {
      await del(oldUrl);
    } catch {
      // Best effort: a leftover old file doesn't affect the app.
    }
  }
  return { ok: true, data: { photoUrl: blob.url } };
}

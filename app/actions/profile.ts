"use server";

import bcrypt from "bcryptjs";
import { put } from "@vercel/blob";
import { sql } from "@/lib/db";
import { createSession, clearSession } from "@/lib/session";
import { z } from "zod";

const PIN_REGEX = /^\d{4}$/;

const createProfileSchema = z.object({
  householdId: z.string().uuid(),
  displayName: z.string().trim().min(1, "Name is required").max(60),
  pin: z.string().regex(PIN_REGEX, "PIN must be exactly 4 digits"),
});

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/**
 * Creates a new family member profile. A photo is required — signup
 * cannot succeed without one, per the build plan's "no empty avatars" rule.
 */
export async function createProfile(formData: FormData): Promise<ActionResult<{ profileId: string }>> {
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) {
    return { ok: false, error: "A profile photo is required to sign up." };
  }
  if (!photo.type.startsWith("image/")) {
    return { ok: false, error: "Profile photo must be an image file." };
  }
  const MAX_BYTES = 8 * 1024 * 1024; // 8MB
  if (photo.size > MAX_BYTES) {
    return { ok: false, error: "Profile photo must be under 8MB." };
  }

  const parsed = createProfileSchema.safeParse({
    householdId: formData.get("householdId"),
    displayName: formData.get("displayName"),
    pin: formData.get("pin"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const { householdId, displayName, pin } = parsed.data;

  // Confirm household exists before uploading anything.
  const household = await sql`select id from households where id = ${householdId}`;
  if (household.length === 0) {
    return { ok: false, error: "Household not found." };
  }

  const blob = await put(`profile-photos/${crypto.randomUUID()}-${photo.name}`, photo, {
    access: "public",
    addRandomSuffix: false,
  });

  const pinHash = await bcrypt.hash(pin, 10);

  // The first profile created in a household becomes its admin —
  // no manual setup needed to make Gabriel the admin.
  const existingCount = await sql`
    select count(*)::int as count from profiles where household_id = ${householdId}
  `;
  const isFirstProfile = (existingCount[0].count as number) === 0;

  const rows = await sql`
    insert into profiles (household_id, display_name, photo_url, pin_hash, is_admin)
    values (${householdId}, ${displayName}, ${blob.url}, ${pinHash}, ${isFirstProfile})
    returning id
  `;

  const profileId = rows[0].id as string;
  await createSession(profileId);

  return { ok: true, data: { profileId } };
}

const unlockSchema = z.object({
  profileId: z.string().uuid(),
  pin: z.string().regex(PIN_REGEX, "PIN must be 4 digits"),
});

/**
 * Verifies a PIN against the stored hash and, if correct, starts a session.
 * If the profile was flagged for reset by the admin, this call instead
 * returns needsNewPin: true so the UI can prompt for a replacement PIN
 * (any 4 digits accepted in that case, since the old PIN was invalidated).
 */
export async function unlockProfile(
  input: unknown
): Promise<ActionResult<{ needsNewPin: boolean }>> {
  const parsed = unlockSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Enter a 4-digit PIN." };
  }
  const { profileId, pin } = parsed.data;

  const rows = await sql`
    select pin_hash, needs_pin_reset from profiles where id = ${profileId}
  `;
  if (rows.length === 0) {
    return { ok: false, error: "Profile not found." };
  }

  const { pin_hash, needs_pin_reset } = rows[0] as {
    pin_hash: string;
    needs_pin_reset: boolean;
  };

  if (needs_pin_reset) {
    // Admin cleared the old PIN — any new 4-digit PIN is accepted here,
    // then set as the profile's PIN (see setNewPinAfterReset below).
    return { ok: true, data: { needsNewPin: true } };
  }

  const matches = await bcrypt.compare(pin, pin_hash);
  if (!matches) {
    return { ok: false, error: "Incorrect PIN." };
  }

  await createSession(profileId);
  return { ok: true, data: { needsNewPin: false } };
}

const newPinSchema = z.object({
  profileId: z.string().uuid(),
  newPin: z.string().regex(PIN_REGEX, "PIN must be 4 digits"),
});

/** Sets a fresh PIN after an admin-initiated reset, then starts the session. */
export async function setNewPinAfterReset(input: unknown): Promise<ActionResult> {
  const parsed = newPinSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Enter a 4-digit PIN." };
  }
  const { profileId, newPin } = parsed.data;

  const rows = await sql`select needs_pin_reset from profiles where id = ${profileId}`;
  if (rows.length === 0 || !rows[0].needs_pin_reset) {
    return { ok: false, error: "This profile isn't awaiting a PIN reset." };
  }

  const pinHash = await bcrypt.hash(newPin, 10);
  await sql`
    update profiles set pin_hash = ${pinHash}, needs_pin_reset = false
    where id = ${profileId}
  `;

  await createSession(profileId);
  return { ok: true, data: undefined };
}

export async function lockProfile(): Promise<void> {
  await clearSession();
}

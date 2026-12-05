"use server";

import { sql } from "@/lib/db";
import { getSessionProfileId } from "@/lib/session";
import type { ActionResult } from "./profile";

/**
 * "Forgot PIN?" — logs a pending request and emails the admin.
 * Email sending is stubbed behind sendAdminEmail() below; wire up
 * Resend (or another provider) by setting RESEND_API_KEY and
 * ADMIN_EMAIL in Vercel's environment variables.
 */
export async function requestPinReset(profileId: string): Promise<ActionResult> {
  const rows = await sql`select display_name from profiles where id = ${profileId}`;
  if (rows.length === 0) {
    return { ok: false, error: "Profile not found." };
  }
  const displayName = rows[0].display_name as string;

  await sql`
    insert into pin_reset_requests (profile_id)
    values (${profileId})
  `;

  await sendAdminEmail({
    subject: "Faith & Wellness Challenge: PIN reset requested",
    body: `${displayName} tapped "Forgot PIN?" and needs their PIN reset. Open the admin screen to reset it.`,
  });

  return { ok: true, data: undefined };
}

/** Count of pending requests, for the admin screen's badge. */
export async function getPendingPinResetCount(): Promise<number> {
  const profileId = await getSessionProfileId();
  if (!profileId) return 0;

  const isAdminRows = await sql`select is_admin from profiles where id = ${profileId}`;
  if (isAdminRows.length === 0 || !isAdminRows[0].is_admin) return 0;

  const rows = await sql`
    select count(*)::int as count from pin_reset_requests where resolved_at is null
  `;
  return rows[0].count as number;
}

export type PendingReset = {
  requestId: string;
  profileId: string;
  displayName: string;
  photoUrl: string;
  requestedAt: string;
};

export async function listPendingPinResets(): Promise<PendingReset[]> {
  const profileId = await getSessionProfileId();
  if (!profileId) return [];

  const isAdminRows = await sql`select is_admin from profiles where id = ${profileId}`;
  if (isAdminRows.length === 0 || !isAdminRows[0].is_admin) return [];

  const rows = await sql`
    select r.id as request_id, p.id as profile_id, p.display_name, p.photo_url, r.requested_at
    from pin_reset_requests r
    join profiles p on p.id = r.profile_id
    where r.resolved_at is null
    order by r.requested_at asc
  `;

  return rows.map((r) => ({
    requestId: r.request_id as string,
    profileId: r.profile_id as string,
    displayName: r.display_name as string,
    photoUrl: r.photo_url as string,
    requestedAt: r.requested_at as string,
  }));
}

/**
 * Admin action: approves a pending reset. Flags the profile so its next
 * unlock attempt prompts for a brand-new PIN instead of checking the old one.
 */
export async function approvePinReset(requestId: string, profileId: string): Promise<ActionResult> {
  const adminId = await getSessionProfileId();
  if (!adminId) return { ok: false, error: "Not signed in." };

  const adminRows = await sql`select is_admin from profiles where id = ${adminId}`;
  if (adminRows.length === 0 || !adminRows[0].is_admin) {
    return { ok: false, error: "Only the admin can approve a PIN reset." };
  }

  await sql`update profiles set needs_pin_reset = true where id = ${profileId}`;
  await sql`
    update pin_reset_requests
    set resolved_at = now(), resolved_by = ${adminId}
    where id = ${requestId}
  `;

  return { ok: true, data: undefined };
}

async function sendAdminEmail({ subject, body }: { subject: string; body: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!apiKey || !adminEmail) {
    console.warn(
      "[pin-reset] RESEND_API_KEY or ADMIN_EMAIL not set — skipping email. Would have sent:",
      subject
    );
    return;
  }

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "Faith & Wellness Challenge <onboarding@resend.dev>",
      to: adminEmail,
      subject,
      text: body,
    }),
  });
}

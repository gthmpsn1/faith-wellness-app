import { cookies } from "next/headers";
import crypto from "node:crypto";

const COOKIE_NAME = "fwc_session";
const SECRET = process.env.SESSION_SECRET;

if (!SECRET) {
  throw new Error(
    "SESSION_SECRET is not set. Add it as a Vercel environment variable (any long random string)."
  );
}

function sign(profileId: string): string {
  const hmac = crypto.createHmac("sha256", SECRET as string);
  hmac.update(profileId);
  return hmac.digest("hex");
}

/**
 * Called after a correct PIN is entered. Sets an httpOnly, signed cookie
 * identifying the unlocked profile. The signature stops someone from
 * editing the cookie to switch profiles without the PIN — it does not
 * add real security beyond that; see build plan notes on PIN scope.
 */
export async function createSession(profileId: string) {
  const store = await cookies();
  const signature = sign(profileId);
  store.set(COOKIE_NAME, `${profileId}.${signature}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days — a family device can stay unlocked
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

/** Returns the unlocked profile id for this request, or null if none/invalid. */
export async function getSessionProfileId(): Promise<string | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  if (!raw) return null;

  const [profileId, signature] = raw.split(".");
  if (!profileId || !signature) return null;

  const expected = sign(profileId);
  const valid =
    expected.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));

  return valid ? profileId : null;
}

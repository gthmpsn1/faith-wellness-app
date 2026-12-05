import { NextRequest, NextResponse } from "next/server";
import { awardMilestonesForDate } from "@/app/actions/milestones";
import { yesterdayDateString } from "@/lib/dates";

export const dynamic = "force-dynamic";

/**
 * Vercel Cron hits this once a day, shortly after Pacific midnight (see
 * vercel.json — scheduled in UTC, so it drifts an hour across DST, which
 * is fine for a once-a-day family job). It locks in milestones for the
 * Pacific calendar day that just ended, using each profile's final
 * weigh-in for that day.
 *
 * Protected with CRON_SECRET if that env var is set in Vercel (Project
 * Settings → Environment Variables); without it, this route has no auth
 * of its own, matching Vercel's own guidance for cron routes.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const dateString = yesterdayDateString();
  const awards = await awardMilestonesForDate(dateString);

  return NextResponse.json({ ok: true, date: dateString, awards });
}

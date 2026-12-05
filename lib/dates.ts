/**
 * Date helpers for daily/weekly habit tracking.
 *
 * Everything here uses UTC calendar dates rather than the server's local
 * time, so a day boundary doesn't quietly shift if a serverless function
 * happens to run in a different region. (A future phase could store each
 * profile's own timezone if the family wants exact local-midnight
 * rollovers — not needed yet.)
 */

/** Today's date as YYYY-MM-DD. */
export function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Monday of the ISO week containing the given YYYY-MM-DD date, as YYYY-MM-DD. */
export function weekStartDateString(dateString: string): string {
  const d = new Date(`${dateString}T00:00:00Z`);
  const day = d.getUTCDay(); // 0 = Sunday ... 6 = Saturday
  const diff = day === 0 ? 6 : day - 1; // days since Monday
  d.setUTCDate(d.getUTCDate() - diff);
  return d.toISOString().slice(0, 10);
}

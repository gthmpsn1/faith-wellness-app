import { sql } from "@/lib/db";

/**
 * Additive columns added after the original db/schema.sql was run by hand.
 * Rather than asking anyone to paste SQL into the Neon console again, the
 * app adds any missing ones itself on first use (once per server
 * instance). Only ever ADDs nullable/defaulted columns, never drops or
 * rewrites data, so it's safe to run against the live database.
 */
const REQUIRED_COLUMNS: { table: string; column: string; ddl: () => Promise<unknown> }[] = [
  {
    table: "profiles",
    column: "age",
    ddl: () => sql`alter table profiles add column if not exists age smallint`,
  },
  {
    table: "profiles",
    column: "sex",
    ddl: () => sql`alter table profiles add column if not exists sex text`,
  },
  {
    table: "daily_habit_logs",
    column: "exercise_done",
    ddl: () =>
      sql`alter table daily_habit_logs add column if not exists exercise_done boolean not null default false`,
  },
];

let ready: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const rows = await sql`
        select table_name, column_name from information_schema.columns
        where table_schema = 'public'
          and table_name in ('profiles', 'daily_habit_logs')
      `;
      const existing = new Set(rows.map((r) => `${r.table_name}.${r.column_name}`));
      for (const c of REQUIRED_COLUMNS) {
        if (!existing.has(`${c.table}.${c.column}`)) await c.ddl();
      }
    })().catch((err) => {
      ready = null; // try again on the next request
      throw err;
    });
  }
  return ready;
}

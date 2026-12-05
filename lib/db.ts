import { neon } from "@neondatabase/serverless";

// Vercel's Postgres integration (Neon) sets this automatically once the
// database is connected to the project in the Storage tab.
if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set. Connect a Postgres database to this project in Vercel's Storage tab."
  );
}

export const sql = neon(process.env.DATABASE_URL);

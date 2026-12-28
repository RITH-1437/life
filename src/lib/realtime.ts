import { createRealtime, rawSql } from "@neon/realtime/server";

// Server-only: never import this file from a Client Component.
const realtimeSecret = process.env.NEON_REALTIME_SECRET;
const databaseUrl = process.env.DATABASE_URL;

if (!realtimeSecret) {
  throw new Error("NEON_REALTIME_SECRET is not set. Run `neon env pull --service postgres --service realtime`.");
}

function getDatabaseName(): string {
  if (!databaseUrl) return "neondb";
  try {
    return new URL(databaseUrl).pathname.replace(/^\//, "") || "neondb";
  } catch {
    return "neondb";
  }
}

export type RealtimeNoteRow = {
  id: string;
  body: string;
  created_at: Date;
};

export const realtime = createRealtime({
  secret: realtimeSecret,
  db: getDatabaseName(),
});

export const realtimeNotesQuery = rawSql<RealtimeNoteRow>(
  `SELECT id, body, created_at FROM realtime_notes ORDER BY created_at DESC LIMIT 50`,
);

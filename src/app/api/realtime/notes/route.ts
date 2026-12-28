import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { handleDbError, parseJsonBody } from "@/lib/api";
import { db } from "@/lib/neon";
import { realtime, realtimeNotesQuery } from "@/lib/realtime";
import { realtimeNotes } from "@/schema/schema";

const MAX_NOTE_LENGTH = 500;

export async function GET() {
  const url = process.env.NEON_REALTIME_URL;
  if (!url) {
    return NextResponse.json({ error: "NEON_REALTIME_URL is not configured" }, { status: 500 });
  }

  try {
    const sealed = await realtime.seal({ query: realtimeNotesQuery });
    // Never return NEON_REALTIME_SECRET — only the public WebSocket URL and sealed query token.
    return NextResponse.json({ url, sealed });
  } catch (err) {
    console.error("Failed to seal realtime query:", err);
    return NextResponse.json({ error: "Failed to seal live query" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;

  const rawBody = parsed.data.body;
  if (typeof rawBody !== "string") {
    return NextResponse.json({ error: "body must be a string" }, { status: 400 });
  }

  const body = rawBody.trim();
  if (body.length < 1 || body.length > MAX_NOTE_LENGTH) {
    return NextResponse.json(
      { error: `body must be between 1 and ${MAX_NOTE_LENGTH} characters` },
      { status: 400 },
    );
  }

  try {
    const [created] = await db
      .insert(realtimeNotes)
      .values({ body })
      .returning({
        id: realtimeNotes.id,
        body: realtimeNotes.body,
        createdAt: realtimeNotes.createdAt,
        txid: sql<string>`pg_current_xact_id()::text`,
      });

    return NextResponse.json(
      {
        data: {
          id: created.id,
          body: created.body,
          created_at: created.createdAt,
        },
        txid: created.txid,
      },
      { status: 201 },
    );
  } catch (err) {
    return handleDbError(err);
  }
}

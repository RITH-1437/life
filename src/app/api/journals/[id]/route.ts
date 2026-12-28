import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { handleDbError, isValidUuid, parseJsonBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { journals } from "@/schema/schema";
import {
  journalColumns,
  validateContent,
  validateMood,
  validateTitle,
} from "../validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const session = await requireUser(request);
  if (!session.ok) {
    return session.response;
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid journal id" }, { status: 400 });
  }

  try {
    const [journal] = await db
      .select(journalColumns)
      .from(journals)
      .where(and(eq(journals.id, id), eq(journals.userId, session.userId)))
      .limit(1);

    if (!journal) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    return NextResponse.json({ data: journal }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await requireUser(request);
  if (!session.ok) {
    return session.response;
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid journal id" }, { status: 400 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { data } = parsed;
  const updates: {
    title?: string;
    content?: string | null;
    mood?: string | null;
  } = {};

  if (data.title !== undefined) {
    const titleResult = validateTitle(data.title);
    if (!titleResult.ok) {
      return NextResponse.json({ error: titleResult.error }, { status: 400 });
    }
    updates.title = titleResult.value;
  }

  if (data.content !== undefined) {
    const contentResult = validateContent(data.content);
    if (!contentResult.ok) {
      return NextResponse.json({ error: contentResult.error }, { status: 400 });
    }
    updates.content = contentResult.value;
  }

  if (data.mood !== undefined) {
    const moodResult = validateMood(data.mood);
    if (!moodResult.ok) {
      return NextResponse.json({ error: moodResult.error }, { status: 400 });
    }
    updates.mood = moodResult.value;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      {
        error:
          "At least one updatable field (title, content, mood) is required",
      },
      { status: 400 },
    );
  }

  try {
    const [updated] = await db
      .update(journals)
      .set(updates)
      .where(and(eq(journals.id, id), eq(journals.userId, session.userId)))
      .returning(journalColumns);

    if (!updated) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const session = await requireUser(request);
  if (!session.ok) {
    return session.response;
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid journal id" }, { status: 400 });
  }

  try {
    const [deleted] = await db
      .delete(journals)
      .where(and(eq(journals.id, id), eq(journals.userId, session.userId)))
      .returning(journalColumns);

    if (!deleted) {
      return NextResponse.json({ error: "Journal not found" }, { status: 404 });
    }

    return NextResponse.json({ data: deleted }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

import { and, desc, eq, type SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import {
  handleDbError,
  parseJsonBody,
  parsePagination,
} from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { journals } from "@/schema/schema";
import {
  journalColumns,
  validateContent,
  validateMood,
  validateMoodQuery,
  validateTitle,
} from "./validation";

export async function GET(request: NextRequest) {
  const session = await requireUser(request);
  if (!session.ok) {
    return session.response;
  }

  const { searchParams } = request.nextUrl;
  const pagination = parsePagination(searchParams);
  if (!pagination.ok) {
    return pagination.response;
  }

  const conditions: SQL[] = [eq(journals.userId, session.userId)];

  const rawMood = searchParams.get("mood");
  if (rawMood !== null) {
    const moodResult = validateMoodQuery(rawMood);
    if (!moodResult.ok) {
      return NextResponse.json({ error: moodResult.error }, { status: 400 });
    }
    conditions.push(eq(journals.mood, moodResult.value));
  }

  try {
    const rows = await db
      .select(journalColumns)
      .from(journals)
      .where(and(...conditions))
      .orderBy(desc(journals.createdAt), desc(journals.id))
      .limit(pagination.limit)
      .offset(pagination.offset);

    return NextResponse.json(
      {
        data: rows,
        pagination: {
          limit: pagination.limit,
          offset: pagination.offset,
          count: rows.length,
        },
      },
      { status: 200 },
    );
  } catch (err) {
    return handleDbError(err);
  }
}

export async function POST(request: NextRequest) {
  const session = await requireUser(request);
  if (!session.ok) {
    return session.response;
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { data } = parsed;

  const titleResult = validateTitle(data.title);
  if (!titleResult.ok) {
    return NextResponse.json({ error: titleResult.error }, { status: 400 });
  }

  let content: string | null | undefined;
  if (data.content !== undefined) {
    const contentResult = validateContent(data.content);
    if (!contentResult.ok) {
      return NextResponse.json({ error: contentResult.error }, { status: 400 });
    }
    content = contentResult.value;
  }

  let mood: string | null | undefined;
  if (data.mood !== undefined) {
    const moodResult = validateMood(data.mood);
    if (!moodResult.ok) {
      return NextResponse.json({ error: moodResult.error }, { status: 400 });
    }
    mood = moodResult.value;
  }

  try {
    const [created] = await db
      .insert(journals)
      .values({
        userId: session.userId,
        title: titleResult.value,
        ...(content !== undefined ? { content } : {}),
        ...(mood !== undefined ? { mood } : {}),
      })
      .returning(journalColumns);

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleDbError(err, {
      foreignKey: "Referenced user does not exist",
    });
  }
}

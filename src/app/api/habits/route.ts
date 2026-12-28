import { and, desc, eq, type SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import {
  handleDbError,
  parseJsonBody,
  parsePagination,
} from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { habits } from "@/schema/schema";
import {
  habitColumns,
  validateDescription,
  validateFrequency,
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

  const conditions: SQL[] = [eq(habits.userId, session.userId)];

  const rawFrequency = searchParams.get("frequency");
  if (rawFrequency !== null) {
    const frequencyResult = validateFrequency(rawFrequency);
    if (!frequencyResult.ok) {
      return NextResponse.json(
        { error: frequencyResult.error },
        { status: 400 },
      );
    }
    conditions.push(eq(habits.frequency, frequencyResult.value));
  }

  try {
    const rows = await db
      .select(habitColumns)
      .from(habits)
      .where(and(...conditions))
      .orderBy(desc(habits.createdAt), desc(habits.id))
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

  let description: string | null | undefined;
  if (data.description !== undefined) {
    const descriptionResult = validateDescription(data.description);
    if (!descriptionResult.ok) {
      return NextResponse.json(
        { error: descriptionResult.error },
        { status: 400 },
      );
    }
    description = descriptionResult.value;
  }

  let frequency: string | undefined;
  if (data.frequency !== undefined) {
    const frequencyResult = validateFrequency(data.frequency);
    if (!frequencyResult.ok) {
      return NextResponse.json(
        { error: frequencyResult.error },
        { status: 400 },
      );
    }
    frequency = frequencyResult.value;
  }

  try {
    const [created] = await db
      .insert(habits)
      .values({
        userId: session.userId,
        title: titleResult.value,
        ...(description !== undefined ? { description } : {}),
        ...(frequency !== undefined ? { frequency } : {}),
      })
      .returning(habitColumns);

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleDbError(err, {
      foreignKey: "Referenced user does not exist",
    });
  }
}

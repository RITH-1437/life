import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import {
  handleDbError,
  isValidUuid,
  parseJsonBody,
  parsePagination,
} from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { habitLogs, habits } from "@/schema/schema";
import { ownHabitIds } from "./ownership";
import {
  habitLogColumns,
  validateCompleted,
  validateCompletedQuery,
  validateHabitId,
  validateLogDate,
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

  const conditions: SQL[] = [inArray(habitLogs.habitId, ownHabitIds(session.userId))];

  const rawHabitId = searchParams.get("habitId");
  if (rawHabitId !== null) {
    if (!isValidUuid(rawHabitId)) {
      return NextResponse.json(
        { error: "habitId must be a valid UUID" },
        { status: 400 },
      );
    }
    conditions.push(eq(habitLogs.habitId, rawHabitId));
  }

  const rawLogDate = searchParams.get("logDate");
  if (rawLogDate !== null) {
    const logDateResult = validateLogDate(rawLogDate);
    if (!logDateResult.ok) {
      return NextResponse.json(
        { error: logDateResult.error },
        { status: 400 },
      );
    }
    conditions.push(eq(habitLogs.logDate, logDateResult.value));
  }

  const rawCompleted = searchParams.get("completed");
  if (rawCompleted !== null) {
    const completedResult = validateCompletedQuery(rawCompleted);
    if (!completedResult.ok) {
      return NextResponse.json(
        { error: completedResult.error },
        { status: 400 },
      );
    }
    conditions.push(eq(habitLogs.completed, completedResult.value));
  }

  try {
    const rows = await db
      .select(habitLogColumns)
      .from(habitLogs)
      .where(and(...conditions))
      .orderBy(desc(habitLogs.logDate), desc(habitLogs.createdAt), desc(habitLogs.id))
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

  const habitIdResult = validateHabitId(data.habitId);
  if (!habitIdResult.ok) {
    return NextResponse.json({ error: habitIdResult.error }, { status: 400 });
  }

  const logDateResult = validateLogDate(data.logDate);
  if (!logDateResult.ok) {
    return NextResponse.json({ error: logDateResult.error }, { status: 400 });
  }

  let completed: boolean | undefined;
  if (data.completed !== undefined) {
    const completedResult = validateCompleted(data.completed);
    if (!completedResult.ok) {
      return NextResponse.json(
        { error: completedResult.error },
        { status: 400 },
      );
    }
    completed = completedResult.value;
  }

  try {
    const [habit] = await db
      .select({ id: habits.id })
      .from(habits)
      .where(and(eq(habits.id, habitIdResult.value), eq(habits.userId, session.userId)))
      .limit(1);

    if (!habit) {
      return NextResponse.json(
        { error: "Referenced habit does not exist" },
        { status: 400 },
      );
    }

    const [created] = await db
      .insert(habitLogs)
      .values({
        habitId: habitIdResult.value,
        logDate: logDateResult.value,
        ...(completed !== undefined ? { completed } : {}),
      })
      .returning(habitLogColumns);

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleDbError(err, {
      unique: "A log for this habit and date already exists",
      foreignKey: "Referenced habit does not exist",
    });
  }
}

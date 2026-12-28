import { and, eq, inArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { handleDbError, isValidUuid, parseJsonBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { habitLogs } from "@/schema/schema";
import { ownHabitIds } from "../ownership";
import {
  habitLogColumns,
  validateCompleted,
  validateLogDate,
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
    return NextResponse.json(
      { error: "Invalid habit log id" },
      { status: 400 },
    );
  }

  try {
    const [habitLog] = await db
      .select(habitLogColumns)
      .from(habitLogs)
      .where(and(eq(habitLogs.id, id), inArray(habitLogs.habitId, ownHabitIds(session.userId))))
      .limit(1);

    if (!habitLog) {
      return NextResponse.json(
        { error: "Habit log not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: habitLog }, { status: 200 });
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
    return NextResponse.json(
      { error: "Invalid habit log id" },
      { status: 400 },
    );
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { data } = parsed;
  const updates: {
    logDate?: string;
    completed?: boolean;
  } = {};

  if (data.logDate !== undefined) {
    const logDateResult = validateLogDate(data.logDate);
    if (!logDateResult.ok) {
      return NextResponse.json(
        { error: logDateResult.error },
        { status: 400 },
      );
    }
    updates.logDate = logDateResult.value;
  }

  if (data.completed !== undefined) {
    const completedResult = validateCompleted(data.completed);
    if (!completedResult.ok) {
      return NextResponse.json(
        { error: completedResult.error },
        { status: 400 },
      );
    }
    updates.completed = completedResult.value;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      {
        error: "At least one updatable field (logDate, completed) is required",
      },
      { status: 400 },
    );
  }

  try {
    const [updated] = await db
      .update(habitLogs)
      .set(updates)
      .where(and(eq(habitLogs.id, id), inArray(habitLogs.habitId, ownHabitIds(session.userId))))
      .returning(habitLogColumns);

    if (!updated) {
      return NextResponse.json(
        { error: "Habit log not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (err) {
    return handleDbError(err, {
      unique: "A log for this habit and date already exists",
    });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const session = await requireUser(request);
  if (!session.ok) {
    return session.response;
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid habit log id" },
      { status: 400 },
    );
  }

  try {
    const [deleted] = await db
      .delete(habitLogs)
      .where(and(eq(habitLogs.id, id), inArray(habitLogs.habitId, ownHabitIds(session.userId))))
      .returning(habitLogColumns);

    if (!deleted) {
      return NextResponse.json(
        { error: "Habit log not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: deleted }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

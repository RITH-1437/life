import { and, desc, eq, type SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import {
  handleDbError,
  isValidUuid,
  parseJsonBody,
  parsePagination,
} from "@/lib/api";
import { db } from "@/lib/neon";
import { goals, tasks } from "@/schema/schema";
import {
  taskColumns,
  validateCompleted,
  validateCompletedQuery,
  validateDueDate,
  validateGoalId,
  validateTitle,
  validateUserId,
} from "./validation";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const pagination = parsePagination(searchParams);
  if (!pagination.ok) {
    return pagination.response;
  }

  const conditions: SQL[] = [];

  const rawUserId = searchParams.get("userId");
  if (rawUserId !== null) {
    if (!isValidUuid(rawUserId)) {
      return NextResponse.json(
        { error: "userId must be a valid UUID" },
        { status: 400 },
      );
    }
    conditions.push(eq(tasks.userId, rawUserId));
  }

  const rawGoalId = searchParams.get("goalId");
  if (rawGoalId !== null) {
    if (!isValidUuid(rawGoalId)) {
      return NextResponse.json(
        { error: "goalId must be a valid UUID" },
        { status: 400 },
      );
    }
    conditions.push(eq(tasks.goalId, rawGoalId));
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
    conditions.push(eq(tasks.completed, completedResult.value));
  }

  try {
    const rows = await db
      .select(taskColumns)
      .from(tasks)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(tasks.createdAt), desc(tasks.id))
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
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { data } = parsed;

  const userIdResult = validateUserId(data.userId);
  if (!userIdResult.ok) {
    return NextResponse.json({ error: userIdResult.error }, { status: 400 });
  }

  const titleResult = validateTitle(data.title);
  if (!titleResult.ok) {
    return NextResponse.json({ error: titleResult.error }, { status: 400 });
  }

  let goalId: string | null | undefined;
  if (data.goalId !== undefined) {
    const goalIdResult = validateGoalId(data.goalId);
    if (!goalIdResult.ok) {
      return NextResponse.json({ error: goalIdResult.error }, { status: 400 });
    }
    goalId = goalIdResult.value;
  }

  let dueDate: Date | null | undefined;
  if (data.dueDate !== undefined) {
    const dueDateResult = validateDueDate(data.dueDate);
    if (!dueDateResult.ok) {
      return NextResponse.json({ error: dueDateResult.error }, { status: 400 });
    }
    dueDate = dueDateResult.value;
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
    if (goalId !== undefined && goalId !== null) {
      const [goal] = await db
        .select({ id: goals.id, userId: goals.userId })
        .from(goals)
        .where(eq(goals.id, goalId))
        .limit(1);

      if (!goal) {
        return NextResponse.json(
          { error: "Referenced goal does not exist" },
          { status: 400 },
        );
      }

      if (goal.userId !== userIdResult.value) {
        return NextResponse.json(
          { error: "goalId must belong to the same user" },
          { status: 400 },
        );
      }
    }

    const [created] = await db
      .insert(tasks)
      .values({
        userId: userIdResult.value,
        title: titleResult.value,
        ...(goalId !== undefined ? { goalId } : {}),
        ...(dueDate !== undefined ? { dueDate } : {}),
        ...(completed !== undefined ? { completed } : {}),
      })
      .returning(taskColumns);

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleDbError(err, {
      foreignKey: "Referenced user or goal does not exist",
    });
  }
}

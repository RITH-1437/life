import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { handleDbError, isValidUuid, parseJsonBody } from "@/lib/api";
import { db } from "@/lib/neon";
import { goals, tasks } from "@/schema/schema";
import {
  taskColumns,
  validateCompleted,
  validateDueDate,
  validateGoalId,
  validateTitle,
} from "../validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  try {
    const [task] = await db
      .select(taskColumns)
      .from(tasks)
      .where(eq(tasks.id, id))
      .limit(1);

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ data: task }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { data } = parsed;
  const updates: {
    goalId?: string | null;
    title?: string;
    dueDate?: Date | null;
    completed?: boolean;
  } = {};

  if (data.goalId !== undefined) {
    const goalIdResult = validateGoalId(data.goalId);
    if (!goalIdResult.ok) {
      return NextResponse.json({ error: goalIdResult.error }, { status: 400 });
    }
    updates.goalId = goalIdResult.value;
  }

  if (data.title !== undefined) {
    const titleResult = validateTitle(data.title);
    if (!titleResult.ok) {
      return NextResponse.json({ error: titleResult.error }, { status: 400 });
    }
    updates.title = titleResult.value;
  }

  if (data.dueDate !== undefined) {
    const dueDateResult = validateDueDate(data.dueDate);
    if (!dueDateResult.ok) {
      return NextResponse.json({ error: dueDateResult.error }, { status: 400 });
    }
    updates.dueDate = dueDateResult.value;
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
        error:
          "At least one updatable field (goalId, title, dueDate, completed) is required",
      },
      { status: 400 },
    );
  }

  try {
    if (updates.goalId !== undefined && updates.goalId !== null) {
      const [existingTask] = await db
        .select({ id: tasks.id, userId: tasks.userId })
        .from(tasks)
        .where(eq(tasks.id, id))
        .limit(1);

      if (!existingTask) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }

      const [goal] = await db
        .select({ id: goals.id, userId: goals.userId })
        .from(goals)
        .where(eq(goals.id, updates.goalId))
        .limit(1);

      if (!goal) {
        return NextResponse.json(
          { error: "Referenced goal does not exist" },
          { status: 400 },
        );
      }

      if (goal.userId !== existingTask.userId) {
        return NextResponse.json(
          { error: "goalId must belong to the same user" },
          { status: 400 },
        );
      }
    }

    const [updated] = await db
      .update(tasks)
      .set(updates)
      .where(eq(tasks.id, id))
      .returning(taskColumns);

    if (!updated) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (err) {
    return handleDbError(err, {
      foreignKey: "Referenced goal does not exist",
    });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid task id" }, { status: 400 });
  }

  try {
    const [deleted] = await db
      .delete(tasks)
      .where(eq(tasks.id, id))
      .returning(taskColumns);

    if (!deleted) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ data: deleted }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

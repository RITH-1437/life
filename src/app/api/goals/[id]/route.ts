import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { handleDbError, isValidUuid, parseJsonBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { goals } from "@/schema/schema";
import {
  goalColumns,
  validateDescription,
  validateProgress,
  validateStatus,
  validateTargetDate,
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
    return NextResponse.json({ error: "Invalid goal id" }, { status: 400 });
  }

  try {
    const [goal] = await db
      .select(goalColumns)
      .from(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, session.userId)))
      .limit(1);

    if (!goal) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }

    return NextResponse.json({ data: goal }, { status: 200 });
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
    return NextResponse.json({ error: "Invalid goal id" }, { status: 400 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { data } = parsed;
  const updates: {
    title?: string;
    description?: string | null;
    targetDate?: string | null;
    progress?: string;
    status?: string;
  } = {};

  if (data.title !== undefined) {
    const titleResult = validateTitle(data.title);
    if (!titleResult.ok) {
      return NextResponse.json({ error: titleResult.error }, { status: 400 });
    }
    updates.title = titleResult.value;
  }

  if (data.description !== undefined) {
    const descriptionResult = validateDescription(data.description);
    if (!descriptionResult.ok) {
      return NextResponse.json(
        { error: descriptionResult.error },
        { status: 400 },
      );
    }
    updates.description = descriptionResult.value;
  }

  if (data.targetDate !== undefined) {
    const targetDateResult = validateTargetDate(data.targetDate);
    if (!targetDateResult.ok) {
      return NextResponse.json(
        { error: targetDateResult.error },
        { status: 400 },
      );
    }
    updates.targetDate = targetDateResult.value;
  }

  if (data.progress !== undefined) {
    const progressResult = validateProgress(data.progress);
    if (!progressResult.ok) {
      return NextResponse.json(
        { error: progressResult.error },
        { status: 400 },
      );
    }
    updates.progress = progressResult.value;
  }

  if (data.status !== undefined) {
    const statusResult = validateStatus(data.status);
    if (!statusResult.ok) {
      return NextResponse.json({ error: statusResult.error }, { status: 400 });
    }
    updates.status = statusResult.value;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      {
        error:
          "At least one updatable field (title, description, targetDate, progress, status) is required",
      },
      { status: 400 },
    );
  }

  try {
    const [updated] = await db
      .update(goals)
      .set(updates)
      .where(and(eq(goals.id, id), eq(goals.userId, session.userId)))
      .returning(goalColumns);

    if (!updated) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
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
    return NextResponse.json({ error: "Invalid goal id" }, { status: 400 });
  }

  try {
    const [deleted] = await db
      .delete(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, session.userId)))
      .returning(goalColumns);

    if (!deleted) {
      return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    }

    return NextResponse.json({ data: deleted }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

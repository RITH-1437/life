import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { handleDbError, isValidUuid, parseJsonBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { habits } from "@/schema/schema";
import {
  habitColumns,
  validateDescription,
  validateFrequency,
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
    return NextResponse.json({ error: "Invalid habit id" }, { status: 400 });
  }

  try {
    const [habit] = await db
      .select(habitColumns)
      .from(habits)
      .where(and(eq(habits.id, id), eq(habits.userId, session.userId)))
      .limit(1);

    if (!habit) {
      return NextResponse.json({ error: "Habit not found" }, { status: 404 });
    }

    return NextResponse.json({ data: habit }, { status: 200 });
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
    return NextResponse.json({ error: "Invalid habit id" }, { status: 400 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { data } = parsed;
  const updates: {
    title?: string;
    description?: string | null;
    frequency?: string;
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

  if (data.frequency !== undefined) {
    const frequencyResult = validateFrequency(data.frequency);
    if (!frequencyResult.ok) {
      return NextResponse.json(
        { error: frequencyResult.error },
        { status: 400 },
      );
    }
    updates.frequency = frequencyResult.value;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      {
        error:
          "At least one updatable field (title, description, frequency) is required",
      },
      { status: 400 },
    );
  }

  try {
    const [updated] = await db
      .update(habits)
      .set(updates)
      .where(and(eq(habits.id, id), eq(habits.userId, session.userId)))
      .returning(habitColumns);

    if (!updated) {
      return NextResponse.json({ error: "Habit not found" }, { status: 404 });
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
    return NextResponse.json({ error: "Invalid habit id" }, { status: 400 });
  }

  try {
    const [deleted] = await db
      .delete(habits)
      .where(and(eq(habits.id, id), eq(habits.userId, session.userId)))
      .returning(habitColumns);

    if (!deleted) {
      return NextResponse.json({ error: "Habit not found" }, { status: 404 });
    }

    return NextResponse.json({ data: deleted }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

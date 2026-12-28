import { and, desc, eq, type SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import {
  handleDbError,
  isValidUuid,
  parseJsonBody,
  parsePagination,
} from "@/lib/api";
import { db } from "@/lib/neon";
import { goals } from "@/schema/schema";
import {
  goalColumns,
  validateDescription,
  validateProgress,
  validateStatus,
  validateTargetDate,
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
    conditions.push(eq(goals.userId, rawUserId));
  }

  const rawStatus = searchParams.get("status");
  if (rawStatus !== null) {
    const statusResult = validateStatus(rawStatus);
    if (!statusResult.ok) {
      return NextResponse.json({ error: statusResult.error }, { status: 400 });
    }
    conditions.push(eq(goals.status, statusResult.value));
  }

  try {
    const rows = await db
      .select(goalColumns)
      .from(goals)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(goals.createdAt), desc(goals.id))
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

  let targetDate: string | null | undefined;
  if (data.targetDate !== undefined) {
    const targetDateResult = validateTargetDate(data.targetDate);
    if (!targetDateResult.ok) {
      return NextResponse.json(
        { error: targetDateResult.error },
        { status: 400 },
      );
    }
    targetDate = targetDateResult.value;
  }

  let progress: string | undefined;
  if (data.progress !== undefined) {
    const progressResult = validateProgress(data.progress);
    if (!progressResult.ok) {
      return NextResponse.json(
        { error: progressResult.error },
        { status: 400 },
      );
    }
    progress = progressResult.value;
  }

  let status: string | undefined;
  if (data.status !== undefined) {
    const statusResult = validateStatus(data.status);
    if (!statusResult.ok) {
      return NextResponse.json({ error: statusResult.error }, { status: 400 });
    }
    status = statusResult.value;
  }

  try {
    const [created] = await db
      .insert(goals)
      .values({
        userId: userIdResult.value,
        title: titleResult.value,
        ...(description !== undefined ? { description } : {}),
        ...(targetDate !== undefined ? { targetDate } : {}),
        ...(progress !== undefined ? { progress } : {}),
        ...(status !== undefined ? { status } : {}),
      })
      .returning(goalColumns);

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleDbError(err, {
      foreignKey: "Referenced user does not exist",
    });
  }
}

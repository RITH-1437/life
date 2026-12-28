import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { handleDbError, isValidUuid, parseJsonBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { users } from "@/schema/schema";
import {
  userColumns,
  validateAvatarUrl,
  validateName,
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
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }
  if (id !== session.userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  try {
    const [user] = await db
      .select(userColumns)
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ data: user }, { status: 200 });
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
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }
  if (id !== session.userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { data } = parsed;
  const updates: {
    name?: string;
    avatarUrl?: string | null;
  } = {};

  if (data.email !== undefined) {
    return NextResponse.json(
      { error: "email is managed by sign-in and can't be changed here" },
      { status: 400 },
    );
  }

  if (data.name !== undefined) {
    const nameResult = validateName(data.name);
    if (!nameResult.ok) {
      return NextResponse.json({ error: nameResult.error }, { status: 400 });
    }
    updates.name = nameResult.value;
  }

  if (data.avatarUrl !== undefined) {
    const avatarResult = validateAvatarUrl(data.avatarUrl);
    if (!avatarResult.ok) {
      return NextResponse.json({ error: avatarResult.error }, { status: 400 });
    }
    updates.avatarUrl = avatarResult.value;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      {
        error:
          "At least one updatable field (name, avatarUrl) is required",
      },
      { status: 400 },
    );
  }

  try {
    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning(userColumns);

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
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
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }
  if (id !== session.userId) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  try {
    const [deleted] = await db
      .delete(users)
      .where(eq(users.id, id))
      .returning(userColumns);

    if (!deleted) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ data: deleted }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

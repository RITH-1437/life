import { desc } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { handleDbError, parseJsonBody, parsePagination } from "@/lib/api";
import { db } from "@/lib/neon";
import { users } from "@/schema/schema";
import {
  userColumns,
  validateAvatarUrl,
  validateEmail,
  validateName,
} from "./validation";

export async function GET(request: NextRequest) {
  const pagination = parsePagination(request.nextUrl.searchParams);
  if (!pagination.ok) {
    return pagination.response;
  }

  try {
    const rows = await db
      .select(userColumns)
      .from(users)
      .orderBy(desc(users.createdAt), desc(users.id))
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

  const emailResult = validateEmail(data.email);
  if (!emailResult.ok) {
    return NextResponse.json({ error: emailResult.error }, { status: 400 });
  }

  const nameResult = validateName(data.name);
  if (!nameResult.ok) {
    return NextResponse.json({ error: nameResult.error }, { status: 400 });
  }

  let avatarUrl: string | null | undefined;
  if (data.avatarUrl !== undefined) {
    const avatarResult = validateAvatarUrl(data.avatarUrl);
    if (!avatarResult.ok) {
      return NextResponse.json({ error: avatarResult.error }, { status: 400 });
    }
    avatarUrl = avatarResult.value;
  }

  try {
    const [created] = await db
      .insert(users)
      .values({
        email: emailResult.value,
        name: nameResult.value,
        ...(avatarUrl !== undefined ? { avatarUrl } : {}),
      })
      .returning(userColumns);

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleDbError(err, {
      unique: "A user with this email already exists",
    });
  }
}

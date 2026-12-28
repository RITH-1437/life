import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { handleDbError, parsePagination } from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { users } from "@/schema/schema";
import { userColumns } from "./validation";

export async function GET(request: NextRequest) {
  const session = await requireUser(request);
  if (!session.ok) {
    return session.response;
  }

  const pagination = parsePagination(request.nextUrl.searchParams);
  if (!pagination.ok) {
    return pagination.response;
  }

  try {
    const rows = await db
      .select(userColumns)
      .from(users)
      .where(eq(users.id, session.userId))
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

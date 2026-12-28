import { and, desc, eq, gte, lte, type SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import {
  handleDbError,
  parseJsonBody,
  parsePagination,
} from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { transactions } from "@/schema/schema";
import {
  transactionColumns,
  validateAmount,
  validateCategory,
  validateCategoryQuery,
  validateDateString,
  validateDescription,
  validateType,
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

  const conditions: SQL[] = [eq(transactions.userId, session.userId)];

  const rawType = searchParams.get("type");
  if (rawType !== null) {
    const typeResult = validateType(rawType);
    if (!typeResult.ok) {
      return NextResponse.json({ error: typeResult.error }, { status: 400 });
    }
    conditions.push(eq(transactions.type, typeResult.value));
  }

  const rawCategory = searchParams.get("category");
  if (rawCategory !== null) {
    const categoryResult = validateCategoryQuery(rawCategory);
    if (!categoryResult.ok) {
      return NextResponse.json(
        { error: categoryResult.error },
        { status: 400 },
      );
    }
    conditions.push(eq(transactions.category, categoryResult.value));
  }

  let fromDate: string | undefined;
  const rawFromDate = searchParams.get("fromDate");
  if (rawFromDate !== null) {
    const fromResult = validateDateString(rawFromDate, "fromDate");
    if (!fromResult.ok) {
      return NextResponse.json({ error: fromResult.error }, { status: 400 });
    }
    fromDate = fromResult.value;
    conditions.push(gte(transactions.transactionDate, fromDate));
  }

  let toDate: string | undefined;
  const rawToDate = searchParams.get("toDate");
  if (rawToDate !== null) {
    const toResult = validateDateString(rawToDate, "toDate");
    if (!toResult.ok) {
      return NextResponse.json({ error: toResult.error }, { status: 400 });
    }
    toDate = toResult.value;
    conditions.push(lte(transactions.transactionDate, toDate));
  }

  if (fromDate !== undefined && toDate !== undefined && fromDate > toDate) {
    return NextResponse.json(
      { error: "fromDate must be less than or equal to toDate" },
      { status: 400 },
    );
  }

  try {
    const rows = await db
      .select(transactionColumns)
      .from(transactions)
      .where(and(...conditions))
      .orderBy(
        desc(transactions.transactionDate),
        desc(transactions.createdAt),
        desc(transactions.id),
      )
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

  const typeResult = validateType(data.type);
  if (!typeResult.ok) {
    return NextResponse.json({ error: typeResult.error }, { status: 400 });
  }

  const amountResult = validateAmount(data.amount);
  if (!amountResult.ok) {
    return NextResponse.json({ error: amountResult.error }, { status: 400 });
  }

  const dateResult = validateDateString(
    data.transactionDate,
    "transactionDate",
  );
  if (!dateResult.ok) {
    return NextResponse.json({ error: dateResult.error }, { status: 400 });
  }

  let category: string | null | undefined;
  if (data.category !== undefined) {
    const categoryResult = validateCategory(data.category);
    if (!categoryResult.ok) {
      return NextResponse.json(
        { error: categoryResult.error },
        { status: 400 },
      );
    }
    category = categoryResult.value;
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

  try {
    const [created] = await db
      .insert(transactions)
      .values({
        userId: session.userId,
        type: typeResult.value,
        amount: amountResult.value,
        transactionDate: dateResult.value,
        ...(category !== undefined ? { category } : {}),
        ...(description !== undefined ? { description } : {}),
      })
      .returning(transactionColumns);

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleDbError(err, {
      foreignKey: "Referenced user does not exist",
    });
  }
}

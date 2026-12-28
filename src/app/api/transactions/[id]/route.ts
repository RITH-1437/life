import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { handleDbError, isValidUuid, parseJsonBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { transactions } from "@/schema/schema";
import {
  transactionColumns,
  type TransactionType,
  validateAmount,
  validateCategory,
  validateDateString,
  validateDescription,
  validateType,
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
      { error: "Invalid transaction id" },
      { status: 400 },
    );
  }

  try {
    const [transaction] = await db
      .select(transactionColumns)
      .from(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, session.userId)))
      .limit(1);

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: transaction }, { status: 200 });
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
      { error: "Invalid transaction id" },
      { status: 400 },
    );
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { data } = parsed;
  const updates: {
    type?: TransactionType;
    category?: string | null;
    amount?: string;
    description?: string | null;
    transactionDate?: string;
  } = {};

  if (data.type !== undefined) {
    const typeResult = validateType(data.type);
    if (!typeResult.ok) {
      return NextResponse.json({ error: typeResult.error }, { status: 400 });
    }
    updates.type = typeResult.value;
  }

  if (data.category !== undefined) {
    const categoryResult = validateCategory(data.category);
    if (!categoryResult.ok) {
      return NextResponse.json(
        { error: categoryResult.error },
        { status: 400 },
      );
    }
    updates.category = categoryResult.value;
  }

  if (data.amount !== undefined) {
    const amountResult = validateAmount(data.amount);
    if (!amountResult.ok) {
      return NextResponse.json({ error: amountResult.error }, { status: 400 });
    }
    updates.amount = amountResult.value;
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

  if (data.transactionDate !== undefined) {
    const dateResult = validateDateString(
      data.transactionDate,
      "transactionDate",
    );
    if (!dateResult.ok) {
      return NextResponse.json({ error: dateResult.error }, { status: 400 });
    }
    updates.transactionDate = dateResult.value;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      {
        error:
          "At least one updatable field (type, category, amount, description, transactionDate) is required",
      },
      { status: 400 },
    );
  }

  try {
    const [updated] = await db
      .update(transactions)
      .set(updates)
      .where(and(eq(transactions.id, id), eq(transactions.userId, session.userId)))
      .returning(transactionColumns);

    if (!updated) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 },
      );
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
    return NextResponse.json(
      { error: "Invalid transaction id" },
      { status: 400 },
    );
  }

  try {
    const [deleted] = await db
      .delete(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, session.userId)))
      .returning(transactionColumns);

    if (!deleted) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: deleted }, { status: 200 });
  } catch (err) {
    return handleDbError(err);
  }
}

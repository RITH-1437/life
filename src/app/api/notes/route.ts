import { and, desc, eq, ilike, type SQL } from "drizzle-orm";
import { NextRequest } from "next/server";
import {
  handleDbError,
  parseJsonBody,
  parsePagination,
} from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { encryptNoteContent } from "@/lib/notes-crypto";
import { notes, type NoteCategory } from "@/schema/schema";
import {
  escapeLikePattern,
  jsonNoStore,
  noteColumns,
  validateBoolean,
  validateCategory,
  validateContent,
  validateTitle,
  withNoStore,
} from "./validation";

export async function GET(request: NextRequest) {
  const session = await requireUser(request);
  if (!session.ok) {
    return withNoStore(session.response);
  }

  const { searchParams } = request.nextUrl;
  const pagination = parsePagination(searchParams);
  if (!pagination.ok) {
    return withNoStore(pagination.response);
  }

  const conditions: SQL[] = [eq(notes.userId, session.userId)];

  const rawCategory = searchParams.get("category");
  if (rawCategory !== null) {
    const categoryResult = validateCategory(rawCategory);
    if (!categoryResult.ok) {
      return jsonNoStore({ error: categoryResult.error }, 400);
    }
    conditions.push(eq(notes.category, categoryResult.value));
  }

  const rawPinned = searchParams.get("pinned");
  if (rawPinned !== null) {
    if (rawPinned !== "true" && rawPinned !== "false") {
      return jsonNoStore({ error: "pinned must be 'true' or 'false'" }, 400);
    }
    conditions.push(eq(notes.pinned, rawPinned === "true"));
  }

  const rawQ = searchParams.get("q");
  if (rawQ !== null) {
    const q = rawQ.trim();
    if (q.length > 0) {
      conditions.push(ilike(notes.title, `%${escapeLikePattern(q)}%`));
    }
  }

  try {
    const rows = await db
      .select(noteColumns)
      .from(notes)
      .where(and(...conditions))
      .orderBy(desc(notes.pinned), desc(notes.updatedAt), desc(notes.id))
      .limit(pagination.limit)
      .offset(pagination.offset);

    const data = rows.map((row) => {
      const secret = row.isSecret || row.category === "password";
      return {
        ...row,
        content: secret ? "" : row.content,
        masked: secret,
      };
    });

    return jsonNoStore(
      {
        data,
        pagination: {
          limit: pagination.limit,
          offset: pagination.offset,
          count: data.length,
        },
      },
      200,
    );
  } catch (err) {
    return withNoStore(handleDbError(err));
  }
}

export async function POST(request: NextRequest) {
  const session = await requireUser(request);
  if (!session.ok) {
    return withNoStore(session.response);
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return withNoStore(parsed.response);
  }

  const { data } = parsed;

  const titleResult = validateTitle(data.title);
  if (!titleResult.ok) {
    return jsonNoStore({ error: titleResult.error }, 400);
  }

  const contentResult = validateContent(data.content);
  if (!contentResult.ok) {
    return jsonNoStore({ error: contentResult.error }, 400);
  }

  let category: NoteCategory = "note";
  if (data.category !== undefined) {
    const categoryResult = validateCategory(data.category);
    if (!categoryResult.ok) {
      return jsonNoStore({ error: categoryResult.error }, 400);
    }
    category = categoryResult.value;
  }

  let isSecret = false;
  if (data.isSecret !== undefined) {
    const isSecretResult = validateBoolean(data.isSecret, "isSecret");
    if (!isSecretResult.ok) {
      return jsonNoStore({ error: isSecretResult.error }, 400);
    }
    isSecret = isSecretResult.value;
  }

  let pinned = false;
  if (data.pinned !== undefined) {
    const pinnedResult = validateBoolean(data.pinned, "pinned");
    if (!pinnedResult.ok) {
      return jsonNoStore({ error: pinnedResult.error }, 400);
    }
    pinned = pinnedResult.value;
  }

  const effectiveIsSecret = category === "password" ? true : isSecret;

  try {
    const storedContent = effectiveIsSecret
      ? encryptNoteContent(contentResult.value)
      : contentResult.value;

    const [created] = await db
      .insert(notes)
      .values({
        userId: session.userId,
        title: titleResult.value,
        category,
        isSecret: effectiveIsSecret,
        content: storedContent,
        pinned,
      })
      .returning(noteColumns);

    return jsonNoStore(
      {
        data: {
          ...created,
          content: effectiveIsSecret ? "" : created.content,
          masked: effectiveIsSecret,
        },
      },
      201,
    );
  } catch (err) {
    return withNoStore(
      handleDbError(err, {
        foreignKey: "Referenced user does not exist",
      }),
    );
  }
}

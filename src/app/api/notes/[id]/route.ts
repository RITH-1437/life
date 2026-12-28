import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { handleDbError, isValidUuid, parseJsonBody } from "@/lib/api";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/neon";
import { decryptNoteContent, encryptNoteContent } from "@/lib/notes-crypto";
import { notes, type NoteCategory } from "@/schema/schema";
import {
  jsonNoStore,
  noteColumns,
  validateBoolean,
  validateCategory,
  validateContent,
  validateTitle,
  withNoStore,
} from "../validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const session = await requireUser(request);
  if (!session.ok) {
    return withNoStore(session.response);
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return jsonNoStore({ error: "Invalid note id" }, 400);
  }

  try {
    const [row] = await db
      .select(noteColumns)
      .from(notes)
      .where(and(eq(notes.id, id), eq(notes.userId, session.userId)))
      .limit(1);

    if (!row) {
      return jsonNoStore({ error: "Note not found" }, 404);
    }

    const content =
      row.isSecret || row.category === "password"
        ? decryptNoteContent(row.content)
        : row.content;

    return jsonNoStore(
      {
        data: {
          ...row,
          content,
          masked: false,
        },
      },
      200,
    );
  } catch (err) {
    return withNoStore(handleDbError(err));
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await requireUser(request);
  if (!session.ok) {
    return withNoStore(session.response);
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return jsonNoStore({ error: "Invalid note id" }, 400);
  }

  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return withNoStore(parsed.response);
  }

  const { data } = parsed;

  let incomingTitle: string | undefined;
  if (data.title !== undefined) {
    const titleResult = validateTitle(data.title);
    if (!titleResult.ok) {
      return jsonNoStore({ error: titleResult.error }, 400);
    }
    incomingTitle = titleResult.value;
  }

  let incomingCategory: NoteCategory | undefined;
  if (data.category !== undefined) {
    const categoryResult = validateCategory(data.category);
    if (!categoryResult.ok) {
      return jsonNoStore({ error: categoryResult.error }, 400);
    }
    incomingCategory = categoryResult.value;
  }

  let incomingIsSecret: boolean | undefined;
  if (data.isSecret !== undefined) {
    const isSecretResult = validateBoolean(data.isSecret, "isSecret");
    if (!isSecretResult.ok) {
      return jsonNoStore({ error: isSecretResult.error }, 400);
    }
    incomingIsSecret = isSecretResult.value;
  }

  let incomingContent: string | undefined;
  if (data.content !== undefined) {
    const contentResult = validateContent(data.content);
    if (!contentResult.ok) {
      return jsonNoStore({ error: contentResult.error }, 400);
    }
    incomingContent = contentResult.value;
  }

  let incomingPinned: boolean | undefined;
  if (data.pinned !== undefined) {
    const pinnedResult = validateBoolean(data.pinned, "pinned");
    if (!pinnedResult.ok) {
      return jsonNoStore({ error: pinnedResult.error }, 400);
    }
    incomingPinned = pinnedResult.value;
  }

  if (
    incomingTitle === undefined &&
    incomingCategory === undefined &&
    incomingIsSecret === undefined &&
    incomingContent === undefined &&
    incomingPinned === undefined
  ) {
    return jsonNoStore(
      {
        error:
          "At least one updatable field (title, category, isSecret, content, pinned) is required",
      },
      400,
    );
  }

  try {
    const [existing] = await db
      .select(noteColumns)
      .from(notes)
      .where(and(eq(notes.id, id), eq(notes.userId, session.userId)))
      .limit(1);

    if (!existing) {
      return jsonNoStore({ error: "Note not found" }, 404);
    }

    const nextCategory = incomingCategory ?? existing.category;
    const nextIsSecret =
      nextCategory === "password"
        ? true
        : (incomingIsSecret ?? existing.isSecret);

    const updates: {
      title?: string;
      category?: NoteCategory;
      isSecret?: boolean;
      content?: string;
      pinned?: boolean;
    } = {};

    if (incomingTitle !== undefined) {
      updates.title = incomingTitle;
    }
    if (incomingCategory !== undefined) {
      updates.category = incomingCategory;
    }
    if (incomingPinned !== undefined) {
      updates.pinned = incomingPinned;
    }
    if (incomingIsSecret !== undefined || nextIsSecret !== existing.isSecret) {
      updates.isSecret = nextIsSecret;
    }

    if (incomingContent !== undefined) {
      updates.content = nextIsSecret
        ? encryptNoteContent(incomingContent)
        : incomingContent;
    } else if (nextIsSecret !== existing.isSecret) {
      const plaintext = existing.isSecret
        ? decryptNoteContent(existing.content)
        : existing.content;
      updates.content = nextIsSecret
        ? encryptNoteContent(plaintext)
        : plaintext;
    }

    const [updated] = await db
      .update(notes)
      .set(updates)
      .where(and(eq(notes.id, id), eq(notes.userId, session.userId)))
      .returning(noteColumns);

    if (!updated) {
      return jsonNoStore({ error: "Note not found" }, 404);
    }

    return jsonNoStore(
      {
        data: {
          ...updated,
          content: nextIsSecret ? "" : updated.content,
          masked: nextIsSecret,
        },
      },
      200,
    );
  } catch (err) {
    return withNoStore(handleDbError(err));
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const session = await requireUser(request);
  if (!session.ok) {
    return withNoStore(session.response);
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return jsonNoStore({ error: "Invalid note id" }, 400);
  }

  try {
    const [deleted] = await db
      .delete(notes)
      .where(and(eq(notes.id, id), eq(notes.userId, session.userId)))
      .returning({ id: notes.id });

    if (!deleted) {
      return jsonNoStore({ error: "Note not found" }, 404);
    }

    return jsonNoStore({ data: { id: deleted.id } }, 200);
  } catch (err) {
    return withNoStore(handleDbError(err));
  }
}

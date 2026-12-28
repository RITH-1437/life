import { NextResponse } from "next/server";
import { NOTE_CATEGORIES, notes, type NoteCategory } from "@/schema/schema";

export const MAX_TITLE_LENGTH = 255;
export const MAX_CONTENT_LENGTH = 50000;

export const noteColumns = {
  id: notes.id,
  userId: notes.userId,
  title: notes.title,
  category: notes.category,
  isSecret: notes.isSecret,
  content: notes.content,
  pinned: notes.pinned,
  createdAt: notes.createdAt,
  updatedAt: notes.updatedAt,
};

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function withNoStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export function jsonNoStore(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export function validateTitle(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "title must be a string" };
  }
  const title = value.trim();
  if (title.length < 1 || title.length > MAX_TITLE_LENGTH) {
    return {
      ok: false,
      error: `title must be between 1 and ${MAX_TITLE_LENGTH} characters`,
    };
  }
  return { ok: true, value: title };
}

export function validateCategory(
  value: unknown,
): ValidationResult<NoteCategory> {
  if (
    typeof value !== "string" ||
    !(NOTE_CATEGORIES as readonly string[]).includes(value)
  ) {
    return {
      ok: false,
      error: `category must be one of: ${NOTE_CATEGORIES.join(", ")}`,
    };
  }
  return { ok: true, value: value as NoteCategory };
}

export function validateContent(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "content must be a string" };
  }
  if (value.trim().length < 1) {
    return { ok: false, error: "content must not be empty" };
  }
  if (value.length > MAX_CONTENT_LENGTH) {
    return {
      ok: false,
      error: `content must be at most ${MAX_CONTENT_LENGTH} characters`,
    };
  }
  return { ok: true, value };
}

export function validateBoolean(
  value: unknown,
  fieldName = "value",
): ValidationResult<boolean> {
  if (typeof value !== "boolean") {
    return { ok: false, error: `${fieldName} must be a boolean` };
  }
  return { ok: true, value };
}

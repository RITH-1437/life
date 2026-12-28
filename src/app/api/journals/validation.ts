import { isValidUuid } from "@/lib/api";
import { journals } from "@/schema/schema";

export const MAX_TITLE_LENGTH = 255;
export const MAX_CONTENT_LENGTH = 50000;
export const MAX_MOOD_LENGTH = 50;

export const journalColumns = {
  id: journals.id,
  userId: journals.userId,
  title: journals.title,
  content: journals.content,
  mood: journals.mood,
  createdAt: journals.createdAt,
  updatedAt: journals.updatedAt,
};

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function validateUserId(value: unknown): ValidationResult<string> {
  if (!isValidUuid(value)) {
    return { ok: false, error: "userId must be a valid UUID" };
  }
  return { ok: true, value };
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

export function validateContent(
  value: unknown,
): ValidationResult<string | null> {
  if (value === null) {
    return { ok: true, value: null };
  }
  if (typeof value !== "string") {
    return { ok: false, error: "content must be a string or null" };
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }
  if (trimmed.length > MAX_CONTENT_LENGTH) {
    return {
      ok: false,
      error: `content must be at most ${MAX_CONTENT_LENGTH} characters`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateMood(value: unknown): ValidationResult<string | null> {
  if (value === null) {
    return { ok: true, value: null };
  }
  if (typeof value !== "string") {
    return { ok: false, error: "mood must be a string or null" };
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }
  if (trimmed.length > MAX_MOOD_LENGTH) {
    return {
      ok: false,
      error: `mood must be at most ${MAX_MOOD_LENGTH} characters`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateMoodQuery(value: string): ValidationResult<string> {
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_MOOD_LENGTH) {
    return {
      ok: false,
      error: `mood must be between 1 and ${MAX_MOOD_LENGTH} characters`,
    };
  }
  return { ok: true, value: trimmed };
}

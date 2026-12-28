import { isValidUuid } from "@/lib/api";
import { habits } from "@/schema/schema";

export const MAX_TITLE_LENGTH = 255;
export const MAX_DESCRIPTION_LENGTH = 10000;
export const MAX_FREQUENCY_LENGTH = 50;

export const habitColumns = {
  id: habits.id,
  userId: habits.userId,
  title: habits.title,
  description: habits.description,
  frequency: habits.frequency,
  createdAt: habits.createdAt,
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

export function validateDescription(
  value: unknown,
): ValidationResult<string | null> {
  if (value === null) {
    return { ok: true, value: null };
  }
  if (typeof value !== "string") {
    return { ok: false, error: "description must be a string or null" };
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }
  if (trimmed.length > MAX_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `description must be at most ${MAX_DESCRIPTION_LENGTH} characters`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateFrequency(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "frequency must be a string" };
  }
  const frequency = value.trim();
  if (frequency.length < 1 || frequency.length > MAX_FREQUENCY_LENGTH) {
    return {
      ok: false,
      error: `frequency must be between 1 and ${MAX_FREQUENCY_LENGTH} characters`,
    };
  }
  return { ok: true, value: frequency };
}

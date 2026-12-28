import { isValidUuid } from "@/lib/api";
import { tasks } from "@/schema/schema";

export const MAX_TITLE_LENGTH = 255;

const ISO_TIMESTAMP_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|([+-])(\d{2}):(\d{2}))$/;

export const taskColumns = {
  id: tasks.id,
  userId: tasks.userId,
  goalId: tasks.goalId,
  title: tasks.title,
  dueDate: tasks.dueDate,
  completed: tasks.completed,
  createdAt: tasks.createdAt,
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

export function validateGoalId(
  value: unknown,
): ValidationResult<string | null> {
  if (value === null) {
    return { ok: true, value: null };
  }
  if (!isValidUuid(value)) {
    return { ok: false, error: "goalId must be a valid UUID or null" };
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

export function validateDueDate(
  value: unknown,
): ValidationResult<Date | null> {
  if (value === null) {
    return { ok: true, value: null };
  }
  if (typeof value !== "string") {
    return {
      ok: false,
      error: "dueDate must be a valid ISO 8601 timestamp string or null",
    };
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }

  const match = ISO_TIMESTAMP_REGEX.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      error:
        "dueDate must be a valid ISO 8601 timestamp with timezone (Z or ±HH:MM)",
    };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    return {
      ok: false,
      error: "dueDate must be a valid calendar date and time",
    };
  }

  const calendarCheck = new Date(0);
  calendarCheck.setUTCFullYear(year, month - 1, day);
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    return {
      ok: false,
      error: "dueDate must be a valid calendar date and time",
    };
  }

  if (hour > 23 || minute > 59 || second > 59) {
    return {
      ok: false,
      error: "dueDate must be a valid calendar date and time",
    };
  }

  if (match[8] !== "Z") {
    const tzHour = Number(match[10]);
    const tzMinute = Number(match[11]);
    if (tzHour > 23 || tzMinute > 59) {
      return {
        ok: false,
        error: "dueDate timezone offset is out of range",
      };
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return {
      ok: false,
      error: "dueDate must be a valid ISO 8601 timestamp",
    };
  }

  return { ok: true, value: parsed };
}

export function validateCompleted(value: unknown): ValidationResult<boolean> {
  if (typeof value !== "boolean") {
    return { ok: false, error: "completed must be a boolean" };
  }
  return { ok: true, value };
}

export function validateCompletedQuery(
  value: string,
): ValidationResult<boolean> {
  if (value === "true") {
    return { ok: true, value: true };
  }
  if (value === "false") {
    return { ok: true, value: false };
  }
  return { ok: false, error: 'completed must be "true" or "false"' };
}

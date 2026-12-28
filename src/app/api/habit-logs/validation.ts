import { isValidUuid } from "@/lib/api";
import { habitLogs } from "@/schema/schema";

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export const habitLogColumns = {
  id: habitLogs.id,
  habitId: habitLogs.habitId,
  logDate: habitLogs.logDate,
  completed: habitLogs.completed,
  createdAt: habitLogs.createdAt,
};

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function validateHabitId(value: unknown): ValidationResult<string> {
  if (!isValidUuid(value)) {
    return { ok: false, error: "habitId must be a valid UUID" };
  }
  return { ok: true, value };
}

export function validateLogDate(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return {
      ok: false,
      error: "logDate must be a valid calendar date in YYYY-MM-DD format",
    };
  }
  const trimmed = value.trim();
  const match = DATE_REGEX.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      error: "logDate must be a valid calendar date in YYYY-MM-DD format",
    };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    return {
      ok: false,
      error: "logDate must be a valid calendar date in YYYY-MM-DD format",
    };
  }
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return {
      ok: false,
      error: "logDate must be a valid calendar date in YYYY-MM-DD format",
    };
  }
  return { ok: true, value: trimmed };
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

import { isValidUuid } from "@/lib/api";
import { goals } from "@/schema/schema";

export const MAX_TITLE_LENGTH = 255;
export const MAX_DESCRIPTION_LENGTH = 10000;
export const MAX_STATUS_LENGTH = 50;

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const PROGRESS_REGEX = /^\d{1,3}(\.\d{1,2})?$/;

export const goalColumns = {
  id: goals.id,
  userId: goals.userId,
  title: goals.title,
  description: goals.description,
  targetDate: goals.targetDate,
  progress: goals.progress,
  status: goals.status,
  createdAt: goals.createdAt,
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

export function validateTargetDate(
  value: unknown,
): ValidationResult<string | null> {
  if (value === null) {
    return { ok: true, value: null };
  }
  if (typeof value !== "string") {
    return { ok: false, error: "targetDate must be a YYYY-MM-DD string or null" };
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }
  const match = DATE_REGEX.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      error: "targetDate must be a valid calendar date in YYYY-MM-DD format",
    };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    return {
      ok: false,
      error: "targetDate must be a valid calendar date in YYYY-MM-DD format",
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
      error: "targetDate must be a valid calendar date in YYYY-MM-DD format",
    };
  }
  return { ok: true, value: trimmed };
}

export function validateProgress(value: unknown): ValidationResult<string> {
  let raw: string;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return {
        ok: false,
        error: "progress must be a number between 0 and 100 with up to 2 decimal places",
      };
    }
    raw = String(value);
  } else if (typeof value === "string") {
    raw = value.trim();
  } else {
    return {
      ok: false,
      error: "progress must be a number or numeric string between 0 and 100",
    };
  }

  if (!PROGRESS_REGEX.test(raw)) {
    return {
      ok: false,
      error: "progress must be a number between 0 and 100 with up to 2 decimal places",
    };
  }

  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return {
      ok: false,
      error: "progress must be between 0 and 100",
    };
  }

  return { ok: true, value: num.toFixed(2) };
}

export function validateStatus(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "status must be a string" };
  }
  const status = value.trim();
  if (status.length < 1 || status.length > MAX_STATUS_LENGTH) {
    return {
      ok: false,
      error: `status must be between 1 and ${MAX_STATUS_LENGTH} characters`,
    };
  }
  return { ok: true, value: status };
}

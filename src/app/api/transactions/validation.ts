import { isValidUuid } from "@/lib/api";
import { transactions } from "@/schema/schema";

export const MAX_CATEGORY_LENGTH = 100;
export const MAX_DESCRIPTION_LENGTH = 10000;
export const MAX_AMOUNT = 9999999999.99;

const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const AMOUNT_REGEX = /^\d{1,10}(\.\d{1,2})?$/;

export type TransactionType = "income" | "expense";

export const transactionColumns = {
  id: transactions.id,
  userId: transactions.userId,
  type: transactions.type,
  category: transactions.category,
  amount: transactions.amount,
  description: transactions.description,
  transactionDate: transactions.transactionDate,
  createdAt: transactions.createdAt,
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

export function validateType(
  value: unknown,
): ValidationResult<TransactionType> {
  if (typeof value !== "string") {
    return { ok: false, error: 'type must be "income" or "expense"' };
  }
  const normalized = value.trim();
  if (normalized !== "income" && normalized !== "expense") {
    return { ok: false, error: 'type must be "income" or "expense"' };
  }
  return { ok: true, value: normalized };
}

export function validateCategory(
  value: unknown,
): ValidationResult<string | null> {
  if (value === null) {
    return { ok: true, value: null };
  }
  if (typeof value !== "string") {
    return { ok: false, error: "category must be a string or null" };
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }
  if (trimmed.length > MAX_CATEGORY_LENGTH) {
    return {
      ok: false,
      error: `category must be at most ${MAX_CATEGORY_LENGTH} characters`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateCategoryQuery(value: string): ValidationResult<string> {
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_CATEGORY_LENGTH) {
    return {
      ok: false,
      error: `category must be between 1 and ${MAX_CATEGORY_LENGTH} characters`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateAmount(value: unknown): ValidationResult<string> {
  let raw: string;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return {
        ok: false,
        error:
          "amount must be a positive number with up to 10 integer digits and 2 decimal places",
      };
    }
    raw = String(value);
  } else if (typeof value === "string") {
    raw = value.trim();
  } else {
    return {
      ok: false,
      error: "amount must be a positive number or numeric string",
    };
  }

  if (!AMOUNT_REGEX.test(raw)) {
    return {
      ok: false,
      error:
        "amount must be a positive number with up to 10 integer digits and 2 decimal places",
    };
  }

  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0 || num > MAX_AMOUNT) {
    return {
      ok: false,
      error: `amount must be greater than 0 and at most ${MAX_AMOUNT}`,
    };
  }

  return { ok: true, value: num.toFixed(2) };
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

export function validateDateString(
  value: unknown,
  fieldName = "transactionDate",
): ValidationResult<string> {
  if (typeof value !== "string") {
    return {
      ok: false,
      error: `${fieldName} must be a valid calendar date in YYYY-MM-DD format`,
    };
  }
  const trimmed = value.trim();
  const match = DATE_REGEX.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      error: `${fieldName} must be a valid calendar date in YYYY-MM-DD format`,
    };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) {
    return {
      ok: false,
      error: `${fieldName} must be a valid calendar date in YYYY-MM-DD format`,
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
      error: `${fieldName} must be a valid calendar date in YYYY-MM-DD format`,
    };
  }
  return { ok: true, value: trimmed };
}

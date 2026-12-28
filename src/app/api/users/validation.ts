import { users } from "@/schema/schema";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_AVATAR_URL_LENGTH = 2048;

export const userColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  avatarUrl: users.avatarUrl,
  createdAt: users.createdAt,
};

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function validateEmail(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "email must be a string" };
  }
  const email = value.trim().toLowerCase();
  if (email.length < 1 || email.length > 255 || !EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      error: "email must be a valid email address (1-255 characters)",
    };
  }
  return { ok: true, value: email };
}

export function validateName(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "name must be a string" };
  }
  const name = value.trim();
  if (name.length < 1 || name.length > 255) {
    return { ok: false, error: "name must be between 1 and 255 characters" };
  }
  return { ok: true, value: name };
}

export function validateAvatarUrl(
  value: unknown,
): ValidationResult<string | null> {
  if (value === null) {
    return { ok: true, value: null };
  }
  if (typeof value !== "string") {
    return { ok: false, error: "avatarUrl must be a string or null" };
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: true, value: null };
  }
  if (trimmed.length > MAX_AVATAR_URL_LENGTH) {
    return {
      ok: false,
      error: `avatarUrl must be at most ${MAX_AVATAR_URL_LENGTH} characters`,
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        ok: false,
        error: "avatarUrl must use http or https protocol",
      };
    }
  } catch {
    return { ok: false, error: "avatarUrl must be a valid http or https URL" };
  }
  return { ok: true, value: trimmed };
}

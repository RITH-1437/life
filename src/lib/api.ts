import { NextResponse } from "next/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NON_NEGATIVE_INT_REGEX = /^\d+$/;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

export async function parseJsonBody(
  request: Request,
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; response: NextResponse }
> {
  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Invalid JSON body" },
          { status: 400 },
        ),
      };
    }
    return { ok: true, data: body as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 },
      ),
    };
  }
}

export function parsePagination(
  searchParams: URLSearchParams,
  opts?: { defaultLimit?: number; maxLimit?: number },
):
  | { ok: true; limit: number; offset: number }
  | { ok: false; response: NextResponse } {
  const defaultLimit = opts?.defaultLimit ?? 50;
  const maxLimit = opts?.maxLimit ?? 100;

  let limit = defaultLimit;
  const rawLimit = searchParams.get("limit");
  if (rawLimit !== null) {
    if (!NON_NEGATIVE_INT_REGEX.test(rawLimit)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: `limit must be an integer between 1 and ${maxLimit}` },
          { status: 400 },
        ),
      };
    }
    const parsedLimit = Number(rawLimit);
    if (
      !Number.isSafeInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > maxLimit
    ) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: `limit must be an integer between 1 and ${maxLimit}` },
          { status: 400 },
        ),
      };
    }
    limit = parsedLimit;
  }

  let offset = 0;
  const rawOffset = searchParams.get("offset");
  if (rawOffset !== null) {
    if (!NON_NEGATIVE_INT_REGEX.test(rawOffset)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "offset must be a non-negative integer" },
          { status: 400 },
        ),
      };
    }
    const parsedOffset = Number(rawOffset);
    if (!Number.isSafeInteger(parsedOffset) || parsedOffset < 0) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "offset must be a non-negative integer" },
          { status: 400 },
        ),
      };
    }
    offset = parsedOffset;
  }

  return { ok: true, limit, offset };
}

function readCode(value: unknown): string | undefined {
  if (typeof value === "object" && value !== null && "code" in value) {
    const code = (value as { code?: unknown }).code;
    if (typeof code === "string") {
      return code;
    }
  }
  return undefined;
}

function readCause(value: unknown): unknown {
  if (typeof value === "object" && value !== null && "cause" in value) {
    return (value as { cause?: unknown }).cause;
  }
  return undefined;
}

export function getPgErrorCode(err: unknown): string | undefined {
  const direct = readCode(err);
  if (direct) return direct;

  const cause = readCause(err);
  const causeCode = readCode(cause);
  if (causeCode) return causeCode;

  const nestedCause = readCause(cause);
  return readCode(nestedCause);
}

export function handleDbError(
  err: unknown,
  messages?: { unique?: string; foreignKey?: string },
): NextResponse {
  const code = getPgErrorCode(err);

  switch (code) {
    case "23505":
      return NextResponse.json(
        { error: messages?.unique ?? "Resource already exists" },
        { status: 409 },
      );
    case "23503":
      return NextResponse.json(
        { error: messages?.foreignKey ?? "Referenced resource does not exist" },
        { status: 400 },
      );
    case "22P02":
      return NextResponse.json(
        { error: "Invalid input syntax" },
        { status: 400 },
      );
    case "23502":
      return NextResponse.json(
        { error: "Missing required field" },
        { status: 400 },
      );
    case "22001":
      return NextResponse.json(
        { error: "Value exceeds maximum allowed length" },
        { status: 400 },
      );
    case "22008":
      return NextResponse.json(
        { error: "Date/time value is out of range" },
        { status: 400 },
      );
    case "22007":
      return NextResponse.json(
        { error: "Invalid date/time format" },
        { status: 400 },
      );
    case "22003":
      return NextResponse.json(
        { error: "Numeric value is out of range" },
        { status: 400 },
      );
    case "22021":
      return NextResponse.json(
        { error: "Input contains invalid characters" },
        { status: 400 },
      );
    default:
      console.error("Database error:", err);
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 },
      );
  }
}

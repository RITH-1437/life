import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { handleDbError } from "@/lib/api";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/neon";
import { users } from "@/schema/schema";

type Result = { ok: true; userId: string } | { ok: false; response: NextResponse };

const fail = (error: string, status: number): Result => ({
  ok: false,
  response: NextResponse.json({ error }, { status }),
});

/** Rejects writes sent by another website using the visitor's cookie. */
function isCrossOrigin(request: Request) {
  if (request.method === "GET" || request.method === "HEAD") return false;
  const origin = request.headers.get("origin");
  if (origin === null) return false; // not sent by a browser page
  return !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host");
}

/**
 * Resolves the signed-in user for an API route. Every query must be limited to
 * the returned userId. The app's `users` row is created on first use, with the
 * same id as the Neon Auth account.
 */
export async function requireUser(request: Request): Promise<Result> {
  if (isCrossOrigin(request)) return fail("Cross-origin request rejected", 403);

  const { data: session } = await auth.getSession();
  const user = session?.user;
  if (!user) return fail("Unauthorized", 401);

  try {
    const find = () => db.select({ id: users.id }).from(users).where(eq(users.id, user.id)).limit(1);

    let [row] = await find();
    if (!row) {
      const email = user.email.toLowerCase();
      await db
        .insert(users)
        .values({
          id: user.id,
          email,
          name: (user.name || email).slice(0, 255),
          avatarUrl: user.image ?? null,
        })
        .onConflictDoNothing();
      [row] = await find();
    }
    // Still missing: another row already holds this email. Never link by email.
    if (!row) return fail("This email belongs to another account", 409);

    return { ok: true, userId: row.id };
  } catch (err) {
    return { ok: false, response: handleDbError(err) };
  }
}

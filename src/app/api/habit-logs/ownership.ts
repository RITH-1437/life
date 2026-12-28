import { eq } from "drizzle-orm";
import { db } from "@/lib/neon";
import { habits } from "@/schema/schema";

/** Subquery of the habit ids that belong to a user. */
export const ownHabitIds = (userId: string) =>
  db.select({ id: habits.id }).from(habits).where(eq(habits.userId, userId));

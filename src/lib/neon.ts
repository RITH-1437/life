import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@/schema/schema";

// Server-only: never import this from a Client Component.
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Add it to .env.local.");
}

/** Raw SQL client: await sql`select 1` */
export const sql = neon(connectionString);

/** Drizzle client bound to the schema in src/schema/schema.ts */
export const db = drizzle({ client: sql, schema });

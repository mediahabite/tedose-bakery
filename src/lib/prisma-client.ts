import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

/**
 * Creates a Prisma client on the pg driver adapter. Used by the app (src/lib/db.ts)
 * and by scripts that run outside Next.js, so it must not import "server-only".
 */
export function createPrismaClient(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add it to .env (see .env.example).");
  }
  // DATABASE_URL points at Supabase's transaction pooler (port 6543). node-postgres
  // doesn't use named prepared statements, so it works with PgBouncer as-is.
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 5 }) });
}

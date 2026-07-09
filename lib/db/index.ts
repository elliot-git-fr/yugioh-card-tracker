import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

// One pooled connection per serverless invocation, via Supabase's
// transaction pooler (pgbouncer) — see .env.example for the expected format.
const client = postgres(connectionString, { prepare: false });

export const db = drizzle(client, { schema });

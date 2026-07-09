import { pgSchema, uuid } from "drizzle-orm/pg-core";

/**
 * Supabase-managed schema. Only the columns needed for FK references are
 * declared here — this schema is never migrated by Drizzle.
 */
export const authSchema = pgSchema("auth");

export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

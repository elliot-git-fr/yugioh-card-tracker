import "server-only";
import { db } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";

export type AuditAction =
  | "auth.register"
  | "auth.login"
  | "auth.login_failed"
  | "auth.logout"
  | "auth.password_reset_requested"
  | "auth.password_reset_completed"
  | "auth.mfa_enrolled"
  | "auth.mfa_disabled"
  | "account.deleted"
  | "collection.card_added"
  | "collection.card_deleted"
  | "collection.bulk_import"
  | "collection.export.csv"
  | "collection.export.json"
  | "collection.import.started"
  | "collection.import.completed"
  | "collection.import.failed"
  | "sync.triggered_manual"
  | "sync.completed";

export async function insertAuditLog(
  userId: string | null,
  action: AuditAction,
  metadata?: Record<string, unknown>,
) {
  await db.insert(auditLogs).values({ userId, action, metadata: metadata ?? null });
}

import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { insertAuditLog } from "@/lib/audit";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getCollectionBackupEntries } from "@/lib/queries/collection-export";
import { buildBackupJson, stringifyBackupJson } from "@/lib/import-export/json";

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [entries, [profile]] = await Promise.all([
    getCollectionBackupEntries(user.id),
    db.select({ locale: profiles.locale }).from(profiles).where(eq(profiles.id, user.id)).limit(1),
  ]);
  const backup = buildBackupJson({ locale: profile?.locale ?? "fr", entries });
  const body = stringifyBackupJson(backup);

  await insertAuditLog(user.id, "collection.export.json", { rowCount: entries.length });

  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="yugioh-collection-backup-${todayStamp()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

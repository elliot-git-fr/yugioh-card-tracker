import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { insertAuditLog } from "@/lib/audit";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { mirrorNextImageBatch } from "@/lib/ygoprodeck/mirror-images";
import { needsSync, syncCardDatabase } from "@/lib/ygoprodeck/sync";

export const maxDuration = 300;

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [profile] = await db.select().from(profiles).where(eq(profiles.id, user.id)).limit(1);
  if (!profile?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { remoteVersion } = await needsSync();
  const syncResult = await syncCardDatabase(remoteVersion);
  const mirrorResult = await mirrorNextImageBatch();

  await insertAuditLog(user.id, "sync.triggered_manual", { remoteVersion, ...syncResult });

  return NextResponse.json({ remoteVersion, syncResult, mirrorResult });
}

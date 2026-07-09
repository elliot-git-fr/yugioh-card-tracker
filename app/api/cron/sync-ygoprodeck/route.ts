import { NextResponse } from "next/server";
import { insertAuditLog } from "@/lib/audit";
import { mirrorNextImageBatch } from "@/lib/ygoprodeck/mirror-images";
import { needsSync, syncCardDatabase } from "@/lib/ygoprodeck/sync";

// Full sync (14k+ cards) can take a while on Supabase's pooled connection —
// give it headroom. Requires a Vercel plan whose function timeout supports
// this (see README).
export const maxDuration = 300;

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { needed, remoteVersion } = await needsSync();

  let syncResult = null;
  if (needed) {
    syncResult = await syncCardDatabase(remoteVersion);
    await insertAuditLog(null, "sync.completed", { remoteVersion, ...syncResult, trigger: "cron" });
  }

  // Progress the image-mirroring backfill by one batch regardless of
  // whether the metadata changed today.
  const mirrorResult = await mirrorNextImageBatch();

  return NextResponse.json({
    metadataSyncPerformed: needed,
    remoteVersion,
    syncResult,
    mirrorResult,
  });
}

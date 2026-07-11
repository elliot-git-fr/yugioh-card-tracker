import { NextResponse } from "next/server";
import { insertAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import { getCollectionExportRows } from "@/lib/queries/collection-export";
import { APP_CSV_HEADERS, stringifyCsvRow, withBom } from "@/lib/import-export/csv";
import type { CollectionExportRow } from "@/lib/import-export/types";

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function rowToFields(row: CollectionExportRow): string[] {
  return APP_CSV_HEADERS.map((header) => String(row[header as keyof CollectionExportRow] ?? ""));
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await getCollectionExportRows(user.id);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(withBom(stringifyCsvRow([...APP_CSV_HEADERS]) + "\r\n")));
      for (const row of rows) {
        controller.enqueue(encoder.encode(stringifyCsvRow(rowToFields(row)) + "\r\n"));
      }
      controller.close();
    },
  });

  await insertAuditLog(user.id, "collection.export.csv", { rowCount: rows.length });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="yugioh-collection-${todayStamp()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

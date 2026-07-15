import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ScannerFixtureTester } from "./scanner-fixture-tester";

/**
 * Phase 16 manual test tool — not a CLI script, because the OCR pipeline
 * (Tesseract.js + Canvas) is fully browser-native; this reuses the exact
 * same recognizeCard()/matchScannedCardAction() code paths the live
 * scanner uses, rather than reimplementing them under a Node canvas
 * polyfill. Dev-only: disabled in production builds.
 */
export default async function ScannerFixturesPage() {
  if (process.env.NODE_ENV === "production") {
    return (
      <div className="mx-auto max-w-lg p-6 text-center text-sm text-muted-foreground">
        This tool is only available in development.
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return <ScannerFixtureTester />;
}

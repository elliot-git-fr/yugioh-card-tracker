import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getSetProgressSummary } from "@/lib/queries/collection-progress";
import { MissingCardsView } from "@/components/collection-progress/missing-cards-view";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default async function SetProgressDetailPage({ params }: { params: Promise<{ setName: string }> }) {
  const { setName: encodedSetName } = await params;
  const setName = decodeURIComponent(encodedSetName);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const summary = await getSetProgressSummary(user.id, setName);
  if (!summary) notFound();

  const t = await getTranslations("collectionProgress.setDetail");
  const missingCount = summary.totalCards - summary.ownedCards;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" render={<Link href="/collection-progress" />}>
        <ArrowLeft className="size-4" />
        {t("backToList")}
      </Button>

      <div className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight">{summary.setName}</h1>
        <p className="text-sm text-muted-foreground">
          {t("progressSummary", { owned: summary.ownedCards, total: summary.totalCards, percent: summary.percent })}
        </p>
        <div className="h-2 max-w-md overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${summary.percent}%` }} />
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold tracking-tight">{t("missingCardsTitle", { count: missingCount })}</h2>
        <MissingCardsView setName={summary.setName} />
      </div>
    </div>
  );
}

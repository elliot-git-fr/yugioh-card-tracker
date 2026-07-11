import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getDashboardStats } from "@/lib/queries/dashboard";
import { getHallOfFame } from "@/lib/queries/hall-of-fame";
import { getDashboardSetInsights } from "@/lib/queries/collection-progress";
import { GlobalProgress } from "@/components/dashboard/global-progress";
import { HallOfFame } from "@/components/dashboard/hall-of-fame";
import { RecentAdditions } from "@/components/dashboard/recent-additions";
import { MostValuable } from "@/components/dashboard/most-valuable";
import { BreakdownList } from "@/components/dashboard/breakdown-list";
import { TopSetsProgress } from "@/components/dashboard/top-sets-progress";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const t = await getTranslations("dashboard");
  const tLanguages = await getTranslations("cardLanguages");

  // getDashboardSetInsights computes the per-set completion aggregation
  // exactly once and feeds both the "top sets" widget and the Hall of
  // Fame's set-completion awards — it used to run twice (once inside
  // getHallOfFame, once here) plus an unused pagination count query.
  const [stats, setInsights, hallOfFameAwards] = await Promise.all([
    getDashboardStats(user.id, t("unspecified")),
    getDashboardSetInsights(user.id, 10),
    getHallOfFame(user.id),
  ]);
  const hallOfFame = {
    ...hallOfFameAwards,
    mostCompletedSet: setInsights.mostCompletedSet,
    leastCompletedSet: setInsights.leastCompletedSet,
  };

  const languageLabel = (bucket: string) => {
    if (bucket === "other") return t("languageBreakdown.other");
    return tLanguages(bucket) || bucket;
  };
  const totalLanguageCopies = stats.byLanguage.reduce((sum, l) => sum + l.count, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>

      <GlobalProgress
        totalCardsInCatalog={stats.totalCardsInCatalog}
        uniqueCardsOwned={stats.uniqueCards}
        totalCopiesOwned={stats.totalCards}
      />

      <HallOfFame data={hallOfFame} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <MostValuable items={stats.mostValuable} totalEstimatedValue={stats.estimatedValue} />
        <BreakdownList
          title={t("byRarity.title")}
          emptyLabel={t("emptyBreakdown")}
          items={stats.byRarity.map((r) => ({ label: r.rarity, count: r.count }))}
        />
        <BreakdownList
          title={t("languageBreakdown.title")}
          emptyLabel={t("emptyBreakdown")}
          items={stats.byLanguage.map((l) => ({
            label: languageLabel(l.bucket),
            count: l.count,
            percent: totalLanguageCopies > 0 ? Math.round((l.count / totalLanguageCopies) * 100) : 0,
          }))}
        />
        <TopSetsProgress items={setInsights.topSets} />
        <RecentAdditions items={stats.recentAdditions} />
      </div>
    </div>
  );
}

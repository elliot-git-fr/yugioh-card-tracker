import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getDashboardStats } from "@/lib/queries/dashboard";
import { StatCard } from "@/components/dashboard/stat-card";
import { RecentAdditions } from "@/components/dashboard/recent-additions";
import { MostValuable } from "@/components/dashboard/most-valuable";
import { BreakdownList } from "@/components/dashboard/breakdown-list";
import { formatCurrency, formatNumber } from "@/lib/format";
import type { Locale } from "@/i18n/locales";
import { Layers, Library, Wallet } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const t = await getTranslations("dashboard");
  const locale = (await getLocale()) as Locale;
  const stats = await getDashboardStats(user.id, t("unspecified"));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label={t("stats.totalCards")}
          value={formatNumber(stats.totalCards, locale)}
          icon={Library}
          accent="primary"
        />
        <StatCard
          label={t("stats.uniqueCards")}
          value={formatNumber(stats.uniqueCards, locale)}
          icon={Layers}
          accent="warning"
        />
        <StatCard
          label={t("stats.estimatedValue")}
          value={formatCurrency(stats.estimatedValue, locale)}
          icon={Wallet}
          accent="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <RecentAdditions items={stats.recentAdditions} />
        <MostValuable items={stats.mostValuable} />
        <BreakdownList
          title={t("byRarity.title")}
          emptyLabel={t("emptyBreakdown")}
          items={stats.byRarity.map((r) => ({ label: r.rarity, count: r.count }))}
        />
        <BreakdownList
          title={t("bySet.title")}
          emptyLabel={t("emptyBreakdown")}
          items={stats.bySet.map((s) => ({ label: s.setName, count: s.count }))}
        />
      </div>
    </div>
  );
}

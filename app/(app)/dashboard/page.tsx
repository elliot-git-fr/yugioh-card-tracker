import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getDashboardStats } from "@/lib/queries/dashboard";
import { StatCard } from "@/components/dashboard/stat-card";
import { RecentAdditions } from "@/components/dashboard/recent-additions";
import { MostValuable } from "@/components/dashboard/most-valuable";
import { BreakdownList } from "@/components/dashboard/breakdown-list";
import { formatCurrency, formatNumber } from "@/lib/format";
import { Layers, Library, Wallet } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const stats = await getDashboardStats(user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Vue d&apos;ensemble de votre collection</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Cartes possédées" value={formatNumber(stats.totalCards)} icon={Library} />
        <StatCard label="Cartes uniques" value={formatNumber(stats.uniqueCards)} icon={Layers} />
        <StatCard label="Valeur estimée" value={formatCurrency(stats.estimatedValue)} icon={Wallet} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RecentAdditions items={stats.recentAdditions} />
        <MostValuable items={stats.mostValuable} />
        <BreakdownList
          title="Répartition par rareté"
          items={stats.byRarity.map((r) => ({ label: r.rarity, count: r.count }))}
        />
        <BreakdownList
          title="Répartition par extension"
          items={stats.bySet.map((s) => ({ label: s.setName, count: s.count }))}
        />
      </div>
    </div>
  );
}

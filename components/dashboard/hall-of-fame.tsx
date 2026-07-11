import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardThumb } from "@/components/card-thumb";
import { CardName } from "@/components/card-name";
import { formatCurrency } from "@/lib/format";
import type { Locale } from "@/i18n/locales";
import type { HallOfFame as HallOfFameData } from "@/lib/queries/hall-of-fame";
import { Clock, Gem, Globe, History, Sparkles, TrendingDown, Trophy, type LucideIcon } from "lucide-react";

function CardAwardTile({
  icon: Icon,
  label,
  cardId,
  name,
  nameFr,
  imageUrlSmall,
  sublabel,
  locale,
}: {
  icon: LucideIcon;
  label: string;
  cardId: string;
  name: string;
  nameFr: string | null;
  imageUrlSmall: string | null;
  sublabel: string;
  locale: Locale;
}) {
  return (
    <Link
      href={`/catalogue/${cardId}`}
      className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:border-primary/40 hover:bg-muted/50"
    >
      <CardThumb src={imageUrlSmall} alt={name} className="w-12 shrink-0" sizes="48px" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Icon className="size-3.5" />
          {label}
        </p>
        <CardName card={{ name, nameFr }} locale={locale} className="block truncate text-sm font-medium" />
        <p className="text-xs text-muted-foreground">{sublabel}</p>
      </div>
    </Link>
  );
}

function SetAwardTile({
  icon: Icon,
  label,
  setName,
  percent,
  ownedCards,
  totalCards,
}: {
  icon: LucideIcon;
  label: string;
  setName: string;
  percent: number;
  ownedCards: number;
  totalCards: number;
}) {
  return (
    <Link
      href={`/collection-progress/${encodeURIComponent(setName)}`}
      className="flex flex-col gap-2 rounded-lg border p-3 transition-colors hover:border-primary/40 hover:bg-muted/50"
    >
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </p>
      <p className="truncate text-sm font-medium">{setName}</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-xs tabular-nums text-muted-foreground">
        {ownedCards} / {totalCards} · {percent}%
      </p>
    </Link>
  );
}

function StatAwardTile({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4.5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

export async function HallOfFame({ data }: { data: HallOfFameData }) {
  const t = await getTranslations("hallOfFame");
  const tLanguages = await getTranslations("cardLanguages");
  const locale = (await getLocale()) as Locale;
  const dateFormatter = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });

  const hasAny =
    data.mostExpensive ||
    data.oldest ||
    data.mostRecent ||
    data.mostCompletedSet ||
    data.leastCompletedSet ||
    data.topRarity ||
    data.topLanguage;
  if (!hasAny) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("title")}</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.mostExpensive ? (
          <CardAwardTile
            icon={Gem}
            label={t("mostExpensive")}
            cardId={data.mostExpensive.cardId}
            name={data.mostExpensive.name}
            nameFr={data.mostExpensive.nameFr}
            imageUrlSmall={data.mostExpensive.imageUrlSmall}
            sublabel={formatCurrency(data.mostExpensive.price, locale)}
            locale={locale}
          />
        ) : null}
        {data.oldest?.tcgDate ? (
          <CardAwardTile
            icon={History}
            label={t("oldest")}
            cardId={data.oldest.cardId}
            name={data.oldest.name}
            nameFr={data.oldest.nameFr}
            imageUrlSmall={data.oldest.imageUrlSmall}
            sublabel={dateFormatter.format(data.oldest.tcgDate)}
            locale={locale}
          />
        ) : null}
        {data.mostRecent ? (
          <CardAwardTile
            icon={Clock}
            label={t("mostRecent")}
            cardId={data.mostRecent.cardId}
            name={data.mostRecent.name}
            nameFr={data.mostRecent.nameFr}
            imageUrlSmall={data.mostRecent.imageUrlSmall}
            sublabel={dateFormatter.format(data.mostRecent.createdAt)}
            locale={locale}
          />
        ) : null}
        {data.mostCompletedSet ? <SetAwardTile icon={Trophy} label={t("mostCompletedSet")} {...data.mostCompletedSet} /> : null}
        {data.leastCompletedSet ? (
          <SetAwardTile icon={TrendingDown} label={t("leastCompletedSet")} {...data.leastCompletedSet} />
        ) : null}
        {data.topRarity ? <StatAwardTile icon={Sparkles} label={t("topRarity")} value={data.topRarity.rarity} /> : null}
        {data.topLanguage ? (
          <StatAwardTile
            icon={Globe}
            label={t("topLanguage")}
            value={tLanguages(data.topLanguage.language) || data.topLanguage.language}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}

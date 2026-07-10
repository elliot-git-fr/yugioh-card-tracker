import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getCardDetail } from "@/lib/queries/card-detail";
import { CardThumb } from "@/components/card-thumb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AddToCollectionButton } from "@/components/catalogue/card-detail/add-to-collection-button";
import { PrintsTable } from "@/components/catalogue/card-detail/prints-table";
import { resolveCardName } from "@/components/card-name";
import { resolveCardDescription } from "@/components/card-description";
import { translateGameLabel } from "@/lib/i18n/game-labels";
import { getMonsterLevelKind } from "@/lib/card-display";
import type { Locale } from "@/i18n/locales";
import { ArrowLeft } from "lucide-react";

export default async function CardDetailPage({ params }: { params: Promise<{ cardId: string }> }) {
  const { cardId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profile] = await db
    .select({ preferredCardLanguage: profiles.preferredCardLanguage })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  const result = await getCardDetail(cardId, user.id);
  if (!result) notFound();
  const { card, prints, ownedQuantity } = result;

  const t = await getTranslations("cardDetail");
  const tFields = await getTranslations("catalogue.fields");
  const locale = (await getLocale()) as Locale;

  const displayName = resolveCardName(card, locale);
  const showEnglishSecondary = locale === "fr" && !!card.nameFr && card.nameFr !== card.name;
  const description = resolveCardDescription(card, locale);
  const levelKind = getMonsterLevelKind(card.type);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" render={<Link href="/catalogue" />}>
        <ArrowLeft className="size-4" />
        {t("backToCatalogue")}
      </Button>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[240px_1fr]">
        <CardThumb src={card.imageUrl} alt={displayName} className="w-full max-w-60" sizes="240px" />

        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{displayName}</h1>
            {showEnglishSecondary ? <p className="text-sm text-muted-foreground">{card.name}</p> : null}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">{translateGameLabel("type", card.type, locale)}</Badge>
            {card.attribute ? (
              <Badge variant="secondary">{translateGameLabel("attribute", card.attribute, locale)}</Badge>
            ) : null}
            {card.race ? <Badge variant="secondary">{translateGameLabel("race", card.race, locale)}</Badge> : null}
            {card.archetype ? <Badge variant="secondary">{card.archetype}</Badge> : null}
          </div>

          {levelKind ? (
            <div className="flex gap-4 text-sm">
              <span>
                <span className="text-muted-foreground">
                  {levelKind === "link" ? tFields("linkRating") : tFields(levelKind)}
                </span>{" "}
                <span className="font-medium">{levelKind === "link" ? card.linkVal : card.level}</span>
              </span>
              {card.atk != null ? (
                <span>
                  <span className="text-muted-foreground">{tFields("atk")}</span>{" "}
                  <span className="font-medium tabular-nums">{card.atk}</span>
                </span>
              ) : null}
              {card.def != null ? (
                <span>
                  <span className="text-muted-foreground">{tFields("def")}</span>{" "}
                  <span className="font-medium tabular-nums">{card.def}</span>
                </span>
              ) : null}
            </div>
          ) : null}

          {description ? <p className="text-sm leading-relaxed text-muted-foreground">{description}</p> : null}

          <p className="text-sm font-medium">{t("ownedQuantity", { quantity: ownedQuantity })}</p>

          <div className="flex flex-wrap gap-2">
            <AddToCollectionButton
              card={{
                id: card.id,
                name: displayName,
                type: card.type,
                imageUrlSmall: card.imageUrl,
                prints: prints.map((p) => ({
                  id: p.id,
                  setName: p.setName,
                  setCode: p.setCode,
                  setRarity: p.setRarity,
                })),
              }}
              defaultLanguage={profile?.preferredCardLanguage ?? "fr"}
            />
            <Button variant="outline" disabled title={t("comingSoon")}>
              {t("addToWishlist")}
            </Button>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold tracking-tight">{t("prints.title")}</h2>
        <PrintsTable prints={prints} />
      </div>
    </div>
  );
}

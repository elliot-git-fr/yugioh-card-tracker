import "server-only";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { withUserRLS } from "@/lib/db/with-rls";
import { cardPrints, cards, userCollection } from "@/lib/db/schema";
import type { SetProgressRow } from "./collection-progress";

type CardAward = {
  cardId: string;
  name: string;
  nameFr: string | null;
  imageUrlSmall: string | null;
};

// The UI-facing shape rendered by <HallOfFame>: the two set-completion
// awards are filled in by the dashboard page from getDashboardSetInsights
// (see below) rather than by this function.
export type HallOfFame = CardAwards & {
  mostCompletedSet: SetProgressRow | null;
  leastCompletedSet: SetProgressRow | null;
};

type CardAwards = {
  mostExpensive: (CardAward & { price: number }) | null;
  oldest: (CardAward & { tcgDate: Date | null }) | null;
  mostRecent: (CardAward & { createdAt: Date }) | null;
  topRarity: { rarity: string; quantity: number } | null;
  topLanguage: { language: string; quantity: number } | null;
};

/**
 * Every award is independently optional: if the underlying data doesn't
 * exist yet for this user (e.g. no priced entries, no entry with a specific
 * print picked), the corresponding field is null and the UI must hide that
 * award rather than invent a value.
 *
 * Deliberately does NOT compute the two set-completion awards — those come
 * from getDashboardSetInsights, which the dashboard page also uses for the
 * "top sets" widget. Computing them here too used to mean the full
 * card_prints aggregation ran twice per dashboard load.
 */
export async function getHallOfFame(userId: string): Promise<CardAwards> {
  return withUserRLS(userId, async (tx) => {
    const imageExpr = sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`;
    const priceExpr = sql`coalesce(${userCollection.estimatedPrice}, ${userCollection.purchasePrice})`;

    const [mostExpensiveRows, oldestRows, mostRecentRows, topRarityRows, topLanguageRows] = await Promise.all([
      tx
        .select({
          cardId: cards.id,
          name: cards.name,
          nameFr: cards.nameFr,
          imageUrlSmall: imageExpr,
          price: sql<string>`${priceExpr}`,
        })
        .from(userCollection)
        .innerJoin(cards, eq(cards.id, userCollection.cardId))
        .where(and(eq(userCollection.userId, userId), isNotNull(priceExpr)))
        .orderBy(sql`${priceExpr} desc`)
        .limit(1),

      tx
        .select({
          cardId: cards.id,
          name: cards.name,
          nameFr: cards.nameFr,
          imageUrlSmall: imageExpr,
          tcgDate: cardPrints.tcgDate,
        })
        .from(userCollection)
        .innerJoin(cards, eq(cards.id, userCollection.cardId))
        .innerJoin(cardPrints, eq(cardPrints.id, userCollection.cardPrintId))
        .where(and(eq(userCollection.userId, userId), isNotNull(cardPrints.tcgDate)))
        .orderBy(sql`${cardPrints.tcgDate} asc`)
        .limit(1),

      tx
        .select({
          cardId: cards.id,
          name: cards.name,
          nameFr: cards.nameFr,
          imageUrlSmall: imageExpr,
          createdAt: userCollection.createdAt,
        })
        .from(userCollection)
        .innerJoin(cards, eq(cards.id, userCollection.cardId))
        .where(eq(userCollection.userId, userId))
        .orderBy(sql`${userCollection.createdAt} desc`)
        .limit(1),

      tx
        .select({
          rarity: cardPrints.setRarity,
          quantity: sql<number>`sum(${userCollection.quantity})::int`,
        })
        .from(userCollection)
        .innerJoin(cardPrints, eq(cardPrints.id, userCollection.cardPrintId))
        .where(and(eq(userCollection.userId, userId), sql`${cardPrints.setRarity} <> ''`))
        .groupBy(cardPrints.setRarity)
        .orderBy(sql`sum(${userCollection.quantity}) desc`)
        .limit(1),

      tx
        .select({
          language: userCollection.language,
          quantity: sql<number>`sum(${userCollection.quantity})::int`,
        })
        .from(userCollection)
        .where(eq(userCollection.userId, userId))
        .groupBy(userCollection.language)
        .orderBy(sql`sum(${userCollection.quantity}) desc`)
        .limit(1),
    ]);

    const mostExpensive = mostExpensiveRows[0];
    const oldest = oldestRows[0];
    const mostRecent = mostRecentRows[0];
    const topRarity = topRarityRows[0];
    const topLanguage = topLanguageRows[0];

    return {
      mostExpensive: mostExpensive ? { ...mostExpensive, price: Number(mostExpensive.price) } : null,
      oldest: oldest ?? null,
      mostRecent: mostRecent ?? null,
      topRarity: topRarity ?? null,
      topLanguage: topLanguage ?? null,
    };
  });
}

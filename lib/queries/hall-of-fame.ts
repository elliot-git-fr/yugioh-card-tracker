import "server-only";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { withUserRLS } from "@/lib/db/with-rls";
import { cardPrints, cards, userCollection } from "@/lib/db/schema";
import { buildSetStatsSubquery } from "./collection-progress";

type CardAward = {
  cardId: string;
  name: string;
  nameFr: string | null;
  imageUrlSmall: string | null;
};

export type HallOfFame = {
  mostExpensive: (CardAward & { price: number }) | null;
  oldest: (CardAward & { tcgDate: Date | null }) | null;
  mostRecent: (CardAward & { createdAt: Date }) | null;
  mostCompletedSet: { setName: string; ownedCards: number; totalCards: number; percent: number } | null;
  leastCompletedSet: { setName: string; ownedCards: number; totalCards: number; percent: number } | null;
  topRarity: { rarity: string; quantity: number } | null;
  topLanguage: { language: string; quantity: number } | null;
};

/**
 * Every award is independently optional: if the underlying data doesn't
 * exist yet for this user (e.g. no priced entries, no entry with a specific
 * print picked), the corresponding field is null and the UI must hide that
 * award rather than invent a value.
 */
export async function getHallOfFame(userId: string): Promise<HallOfFame> {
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

    const setStats = buildSetStatsSubquery(tx, userId);
    const percentSql = sql<number>`round(${setStats.ownedCards}::numeric / nullif(${setStats.totalCards}, 0) * 100)`;
    const startedSets = sql`${setStats.ownedCards} > 0`;

    const [[mostCompletedSet], [leastCompletedSet]] = await Promise.all([
      tx
        .select({ setName: setStats.setName, totalCards: setStats.totalCards, ownedCards: setStats.ownedCards, percent: percentSql })
        .from(setStats)
        .where(startedSets)
        .orderBy(sql`${percentSql} desc`)
        .limit(1),
      tx
        .select({ setName: setStats.setName, totalCards: setStats.totalCards, ownedCards: setStats.ownedCards, percent: percentSql })
        .from(setStats)
        .where(startedSets)
        .orderBy(sql`${percentSql} asc`)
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
      mostCompletedSet: mostCompletedSet ?? null,
      leastCompletedSet: leastCompletedSet ?? null,
      topRarity: topRarity ?? null,
      topLanguage: topLanguage ?? null,
    };
  });
}

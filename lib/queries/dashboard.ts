import "server-only";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { withUserRLS } from "@/lib/db/with-rls";
import { cardPrints, cards, userCollection } from "@/lib/db/schema";

export async function getDashboardStats(userId: string, unspecifiedLabel: string) {
  return withUserRLS(userId, async (tx) => {
    // totalCardsInCatalog is an independent scalar (count of the whole
    // catalogue, unrelated to this user) folded into the same round trip as
    // the user's own totals via a subquery, instead of a separate query.
    const [totals] = await tx
      .select({
        totalCards: sql<number>`coalesce(sum(${userCollection.quantity}), 0)::int`,
        uniqueCards: sql<number>`count(distinct ${userCollection.cardId})::int`,
        estimatedValue: sql<string>`coalesce(sum(coalesce(${userCollection.estimatedPrice}, ${userCollection.purchasePrice}, 0) * ${userCollection.quantity}), 0)`,
        totalCardsInCatalog: sql<number>`(select count(*) from ${cards})::int`,
      })
      .from(userCollection)
      .where(eq(userCollection.userId, userId));

    const recentAdditions = await tx
      .select({
        id: userCollection.id,
        quantity: userCollection.quantity,
        createdAt: userCollection.createdAt,
        cardName: cards.name,
        imageUrlSmall: sql<
          string | null
        >`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
      })
      .from(userCollection)
      .innerJoin(cards, eq(cards.id, userCollection.cardId))
      .where(eq(userCollection.userId, userId))
      .orderBy(sql`${userCollection.createdAt} desc`)
      .limit(5);

    const mostValuable = await tx
      .select({
        id: userCollection.id,
        cardName: cards.name,
        imageUrlSmall: sql<
          string | null
        >`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
        estimatedPrice: userCollection.estimatedPrice,
        quantity: userCollection.quantity,
      })
      .from(userCollection)
      .innerJoin(cards, eq(cards.id, userCollection.cardId))
      .where(
        and(
          eq(userCollection.userId, userId),
          isNotNull(userCollection.estimatedPrice),
        ),
      )
      .orderBy(sql`${userCollection.estimatedPrice} desc`)
      .limit(5);

    // nullif(..., '') handles both cases that mean "no rarity": no print
    // linked at all (LEFT JOIN produces SQL NULL) and a print whose rarity
    // label is genuinely blank in the source data (card_prints.set_rarity
    // is NOT NULL with default '', never SQL NULL, for rows that do exist).
    const byRarity = await tx
      .select({
        rarity:
          sql<string>`coalesce(nullif(${cardPrints.setRarity}, ''), ${unspecifiedLabel})`.as(
            "rarity",
          ),
        count:
          sql<number>`coalesce(sum(${userCollection.quantity}), 0)::int`.as(
            "count",
          ),
      })
      .from(userCollection)
      .leftJoin(cardPrints, eq(cardPrints.id, userCollection.cardPrintId))
      .where(eq(userCollection.userId, userId))
      .groupBy(cardPrints.setRarity)
      .orderBy(sql`count desc`);

    // Bucketed to the 4 groups the language widget cares about — no
    // parameters involved (only column refs + literal strings), so grouping
    // by the same case expression used in SELECT is safe (see the ON
    // CONFLICT/GROUP BY fix history for why that distinction matters here).
    const languageBucket = sql<string>`case
      when ${userCollection.language} = 'fr' then 'fr'
      when ${userCollection.language} = 'en' then 'en'
      when ${userCollection.language} = 'ja' then 'ja'
      else 'other'
    end`;
    const byLanguage = await tx
      .select({
        bucket: languageBucket.as("bucket"),
        count: sql<number>`coalesce(sum(${userCollection.quantity}), 0)::int`.as("count"),
      })
      .from(userCollection)
      .where(eq(userCollection.userId, userId))
      .groupBy(languageBucket)
      .orderBy(sql`count desc`);

    return {
      totalCards: totals?.totalCards ?? 0,
      uniqueCards: totals?.uniqueCards ?? 0,
      estimatedValue: Number(totals?.estimatedValue ?? 0),
      totalCardsInCatalog: totals?.totalCardsInCatalog ?? 0,
      recentAdditions,
      mostValuable,
      byRarity,
      byLanguage,
    };
  });
}

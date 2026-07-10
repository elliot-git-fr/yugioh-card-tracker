import "server-only";
import { eq, sql } from "drizzle-orm";
import { withUserRLS } from "@/lib/db/with-rls";
import { cardPrints, cards } from "@/lib/db/schema";

export async function getCardDetail(cardId: string, userId: string) {
  return withUserRLS(userId, async (tx) => {
    const [card] = await tx
      .select({
        id: cards.id,
        name: cards.name,
        nameFr: cards.nameFr,
        description: cards.description,
        descriptionFr: cards.descriptionFr,
        type: cards.type,
        attribute: cards.attribute,
        race: cards.race,
        archetype: cards.archetype,
        atk: cards.atk,
        def: cards.def,
        level: cards.level,
        linkVal: cards.linkVal,
        linkMarkers: cards.linkMarkers,
        imageUrl: sql<string | null>`coalesce(${cards.imageUrl}, ${cards.ygoprodeckImageUrl})`,
      })
      .from(cards)
      .where(eq(cards.id, cardId))
      .limit(1);

    if (!card) return null;

    const prints = await tx
      .select({
        id: cardPrints.id,
        setName: cardPrints.setName,
        setCode: cardPrints.setCode,
        setRarity: cardPrints.setRarity,
        setPrice: cardPrints.setPrice,
        tcgDate: cardPrints.tcgDate,
      })
      .from(cardPrints)
      .where(eq(cardPrints.cardId, cardId))
      .orderBy(sql`${cardPrints.tcgDate} desc nulls last`);

    const [{ ownedQuantity }] = await tx
      .select({
        ownedQuantity: sql<number>`coalesce((
          select sum(quantity)::int from user_collection
          where card_id = ${cardId} and user_id = ${userId}
        ), 0)`,
      })
      .from(cards)
      .where(eq(cards.id, cardId))
      .limit(1);

    return { card, prints, ownedQuantity };
  });
}

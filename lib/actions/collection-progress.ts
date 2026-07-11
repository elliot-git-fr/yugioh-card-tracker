"use server";

import { and, eq, or, sql } from "drizzle-orm";
import { withUserRLS } from "@/lib/db/with-rls";
import { cardPrints, cards } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getSetProgressPage } from "@/lib/queries/collection-progress";
import { missingCardsQuerySchema, setProgressQuerySchema } from "@/lib/validations/collection-progress";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

// Must match the index expression in lib/db/schema/cards.ts
// (lower(public.immutable_unaccent(...))) for these searches to actually use
// the index — see the same helper in lib/actions/catalogue.ts for details.
function unaccentIlike(column: unknown, term: string) {
  return sql`lower(public.immutable_unaccent(${column})) like lower(public.immutable_unaccent(${`%${term}%`}))`;
}

export async function getSetProgressListAction(rawQuery: unknown) {
  const user = await requireUser();
  const query = setProgressQuerySchema.parse(rawQuery);
  return getSetProgressPage(user.id, query);
}

export async function getMissingCardsAction(rawQuery: unknown) {
  const user = await requireUser();
  const query = missingCardsQuerySchema.parse(rawQuery);

  return withUserRLS(user.id, async (tx) => {
    const conditions = [eq(cardPrints.setName, query.setName)];
    if (query.search) {
      conditions.push(
        or(unaccentIlike(sql`${cards.name}`, query.search), unaccentIlike(sql`${cards.nameFr}`, query.search))!,
      );
    }
    conditions.push(
      sql`not exists (select 1 from user_collection uc where uc.card_id = ${cards.id} and uc.user_id = ${user.id})`,
    );
    const where = and(...conditions);

    const rows = await tx
      .select({
        id: cards.id,
        name: cards.name,
        nameFr: cards.nameFr,
        type: cards.type,
        imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
        rarity: sql<string | null>`string_agg(distinct nullif(${cardPrints.setRarity}, ''), ', ' order by nullif(${cardPrints.setRarity}, ''))`,
      })
      .from(cardPrints)
      .innerJoin(cards, eq(cards.id, cardPrints.cardId))
      .where(where)
      .groupBy(cards.id, cards.name, cards.nameFr, cards.type, cards.imageUrlSmall, cards.ygoprodeckImageUrlSmall)
      .orderBy(query.sortDir === "asc" ? sql`${cards.name} asc` : sql`${cards.name} desc`)
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize);

    const [{ count }] = await tx
      .select({ count: sql<number>`count(distinct ${cards.id})::int` })
      .from(cardPrints)
      .innerJoin(cards, eq(cards.id, cardPrints.cardId))
      .where(where);

    return { rows, total: count, page: query.page, pageSize: query.pageSize };
  });
}

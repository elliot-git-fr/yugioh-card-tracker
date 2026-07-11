"use server";

import { and, eq, exists, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { cardPrints, cards, userCollection } from "@/lib/db/schema";
import { withUserRLS } from "@/lib/db/with-rls";
import { createClient } from "@/lib/supabase/server";
import { catalogueQuerySchema } from "@/lib/validations/catalogue";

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
// the index. `ilike` alone doesn't reliably match a functional btree/trigram
// index built on a `lower(...)` expression — explicit `lower()` + `like` on
// both sides does (measured: ~1.4s parallel seq scan down to a few ms with
// the matching index in place, see the Lot 2C performance audit).
function unaccentIlike(column: SQL, term: string) {
  return sql`lower(public.immutable_unaccent(${column})) like lower(public.immutable_unaccent(${`%${term}%`}))`;
}

export async function getCatalogueAction(rawQuery: unknown) {
  const user = await requireUser();
  const query = catalogueQuerySchema.parse(rawQuery);

  return withUserRLS(user.id, async (tx) => {
    const conditions = [];

    if (query.search) {
      conditions.push(
        or(unaccentIlike(sql`${cards.name}`, query.search), unaccentIlike(sql`${cards.nameFr}`, query.search)),
      );
    }
    if (query.type) conditions.push(eq(cards.type, query.type));
    if (query.frameType) conditions.push(eq(cards.frameType, query.frameType));
    if (query.attribute) conditions.push(eq(cards.attribute, query.attribute));
    if (query.race) conditions.push(eq(cards.race, query.race));
    if (query.archetype) conditions.push(eq(cards.archetype, query.archetype));
    if (query.level !== undefined) conditions.push(eq(cards.level, query.level));
    if (query.atkMin !== undefined) conditions.push(sql`${cards.atk} >= ${query.atkMin}`);
    if (query.atkMax !== undefined) conditions.push(sql`${cards.atk} <= ${query.atkMax}`);
    if (query.defMin !== undefined) conditions.push(sql`${cards.def} >= ${query.defMin}`);
    if (query.defMax !== undefined) conditions.push(sql`${cards.def} <= ${query.defMax}`);

    if (query.setName || query.rarity) {
      const printConditions = [eq(cardPrints.cardId, cards.id)];
      if (query.setName) printConditions.push(eq(cardPrints.setName, query.setName));
      if (query.rarity) printConditions.push(eq(cardPrints.setRarity, query.rarity));
      conditions.push(
        exists(tx.select({ one: sql`1` }).from(cardPrints).where(and(...printConditions))),
      );
    }

    const ownedExists = exists(
      tx
        .select({ one: sql`1` })
        .from(userCollection)
        .where(and(eq(userCollection.cardId, cards.id), eq(userCollection.userId, user.id))),
    );
    if (query.owned === "owned") conditions.push(ownedExists);
    if (query.owned === "missing") conditions.push(sql`not ${ownedExists}`);

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const ownedQuantity = sql<number>`coalesce((
      select sum(${userCollection.quantity})::int from ${userCollection}
      where ${userCollection.cardId} = ${cards.id} and ${userCollection.userId} = ${user.id}
    ), 0)`;
    const releaseDate = sql<Date | null>`(select min(${cardPrints.tcgDate}) from ${cardPrints} where ${cardPrints.cardId} = ${cards.id})`;
    const addedAt = sql<Date | null>`(
      select max(${userCollection.createdAt}) from ${userCollection}
      where ${userCollection.cardId} = ${cards.id} and ${userCollection.userId} = ${user.id}
    )`;

    const orderExpr = {
      name: cards.name,
      releaseDate,
      atk: cards.atk,
      recentlyAdded: addedAt,
    }[query.sortBy];
    const orderBy =
      query.sortDir === "asc" ? sql`${orderExpr} asc nulls last` : sql`${orderExpr} desc nulls last`;

    const [rows, [{ count }]] = await Promise.all([
      tx
        .select({
          id: cards.id,
          name: cards.name,
          nameFr: cards.nameFr,
          type: cards.type,
          frameType: cards.frameType,
          attribute: cards.attribute,
          race: cards.race,
          archetype: cards.archetype,
          atk: cards.atk,
          def: cards.def,
          level: cards.level,
          linkVal: cards.linkVal,
          imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
          ownedQuantity,
        })
        .from(cards)
        .where(where)
        .orderBy(orderBy)
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(cards)
        .where(where),
    ]);

    return { rows, total: count, page: query.page, pageSize: query.pageSize };
  });
}

export async function getCatalogueFilterOptionsAction() {
  await requireUser();

  const [types, frameTypes, attributes, races, archetypes, setNames, rarities] = await Promise.all([
    db.selectDistinct({ value: cards.type }).from(cards).orderBy(cards.type),
    db.selectDistinct({ value: cards.frameType }).from(cards).orderBy(cards.frameType),
    db.selectDistinct({ value: cards.attribute }).from(cards).orderBy(cards.attribute),
    db.selectDistinct({ value: cards.race }).from(cards).orderBy(cards.race),
    db.selectDistinct({ value: cards.archetype }).from(cards).orderBy(cards.archetype),
    db.selectDistinct({ value: cardPrints.setName }).from(cardPrints).orderBy(cardPrints.setName),
    db
      .selectDistinct({ value: cardPrints.setRarity })
      .from(cardPrints)
      .where(sql`${cardPrints.setRarity} <> ''`)
      .orderBy(cardPrints.setRarity),
  ]);

  const clean = (rows: { value: string | null }[]) => rows.map((r) => r.value).filter((v): v is string => !!v);

  return {
    types: clean(types),
    frameTypes: clean(frameTypes),
    attributes: clean(attributes),
    races: clean(races),
    archetypes: clean(archetypes),
    setNames: clean(setNames),
    rarities: clean(rarities),
  };
}

"use server";

import { and, eq, ilike, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { insertAuditLog } from "@/lib/audit";
import { db } from "@/lib/db";
import { cardPrints, cards, userCollection } from "@/lib/db/schema";
import { withUserRLS } from "@/lib/db/with-rls";
import { createClient } from "@/lib/supabase/server";
import {
  addCardToCollectionSchema,
  collectionQuerySchema,
  deleteEntrySchema,
  updateEntrySchema,
  updateQuantitySchema,
} from "@/lib/validations/collection";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

const SORT_COLUMN = {
  name: cards.name,
  price: userCollection.estimatedPrice,
  rarity: cardPrints.setRarity,
  createdAt: userCollection.createdAt,
} as const;

export async function getCollectionAction(rawQuery: unknown) {
  const user = await requireUser();
  const query = collectionQuerySchema.parse(rawQuery);

  return withUserRLS(user.id, async (tx) => {
    const conditions = [eq(userCollection.userId, user.id)];
    if (query.search) conditions.push(ilike(cards.name, `%${query.search}%`));
    if (query.setName) conditions.push(eq(cardPrints.setName, query.setName));
    if (query.rarity) conditions.push(eq(cardPrints.setRarity, query.rarity));
    if (query.type) conditions.push(eq(cards.type, query.type));
    if (query.archetype) conditions.push(eq(cards.archetype, query.archetype));
    if (query.language) conditions.push(eq(userCollection.language, query.language));
    const where = and(...conditions);

    const sortColumn = SORT_COLUMN[query.sortBy];
    const orderBy = query.sortDir === "asc" ? sql`${sortColumn} asc nulls last` : sql`${sortColumn} desc nulls last`;

    const [rows, [{ count }]] = await Promise.all([
      tx
        .select({
          id: userCollection.id,
          quantity: userCollection.quantity,
          condition: userCollection.condition,
          language: userCollection.language,
          isFirstEdition: userCollection.isFirstEdition,
          isFoil: userCollection.isFoil,
          purchasePrice: userCollection.purchasePrice,
          estimatedPrice: userCollection.estimatedPrice,
          storageLocation: userCollection.storageLocation,
          notes: userCollection.notes,
          createdAt: userCollection.createdAt,
          cardId: cards.id,
          cardName: cards.name,
          cardType: cards.type,
          archetype: cards.archetype,
          imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
          setName: cardPrints.setName,
          setRarity: cardPrints.setRarity,
        })
        .from(userCollection)
        .innerJoin(cards, eq(cards.id, userCollection.cardId))
        .leftJoin(cardPrints, eq(cardPrints.id, userCollection.cardPrintId))
        .where(where)
        .orderBy(orderBy)
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(userCollection)
        .innerJoin(cards, eq(cards.id, userCollection.cardId))
        .leftJoin(cardPrints, eq(cardPrints.id, userCollection.cardPrintId))
        .where(where),
    ]);

    return { rows, total: count, page: query.page, pageSize: query.pageSize };
  });
}

export async function getCollectionFilterOptionsAction() {
  const user = await requireUser();

  return withUserRLS(user.id, async (tx) => {
    const [setNames, rarities, types, archetypes, languages] = await Promise.all([
      tx
        .selectDistinct({ value: cardPrints.setName })
        .from(userCollection)
        .innerJoin(cardPrints, eq(cardPrints.id, userCollection.cardPrintId))
        .where(eq(userCollection.userId, user.id))
        .orderBy(cardPrints.setName),
      tx
        .selectDistinct({ value: cardPrints.setRarity })
        .from(userCollection)
        .innerJoin(cardPrints, eq(cardPrints.id, userCollection.cardPrintId))
        .where(and(eq(userCollection.userId, user.id), ne(cardPrints.setRarity, "")))
        .orderBy(cardPrints.setRarity),
      tx
        .selectDistinct({ value: cards.type })
        .from(userCollection)
        .innerJoin(cards, eq(cards.id, userCollection.cardId))
        .where(eq(userCollection.userId, user.id))
        .orderBy(cards.type),
      tx
        .selectDistinct({ value: cards.archetype })
        .from(userCollection)
        .innerJoin(cards, eq(cards.id, userCollection.cardId))
        .where(and(eq(userCollection.userId, user.id), isNotNull(cards.archetype)))
        .orderBy(cards.archetype),
      tx
        .selectDistinct({ value: userCollection.language })
        .from(userCollection)
        .where(eq(userCollection.userId, user.id))
        .orderBy(userCollection.language),
    ]);

    return {
      setNames: setNames.map((r) => r.value).filter((v): v is string => !!v),
      rarities: rarities.map((r) => r.value).filter((v): v is string => !!v),
      types: types.map((r) => r.value).filter((v): v is string => !!v),
      archetypes: archetypes.map((r) => r.value).filter((v): v is string => !!v),
      languages: languages.map((r) => r.value).filter((v): v is string => !!v),
    };
  });
}

export async function searchCatalogAction(query: string) {
  await requireUser();
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const matches = await db
    .select({
      id: cards.id,
      name: cards.name,
      type: cards.type,
      imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
    })
    .from(cards)
    .where(ilike(cards.name, `%${trimmed}%`))
    .orderBy(cards.name)
    .limit(20);

  if (matches.length === 0) return [];

  const prints = await db
    .select({
      id: cardPrints.id,
      cardId: cardPrints.cardId,
      setName: cardPrints.setName,
      setCode: cardPrints.setCode,
      setRarity: cardPrints.setRarity,
    })
    .from(cardPrints)
    .where(
      inArray(
        cardPrints.cardId,
        matches.map((m) => m.id),
      ),
    );

  return matches.map((card) => ({
    ...card,
    prints: prints.filter((p) => p.cardId === card.id),
  }));
}

export async function addCardToCollectionAction(input: unknown) {
  const user = await requireUser();
  const data = addCardToCollectionSchema.parse(input);

  await withUserRLS(user.id, async (tx) => {
    await tx.insert(userCollection).values({
      userId: user.id,
      cardId: data.cardId,
      cardPrintId: data.cardPrintId ?? null,
      quantity: data.quantity,
      condition: data.condition,
      language: data.language,
      isFirstEdition: data.isFirstEdition,
      isFoil: data.isFoil,
      purchasePrice: data.purchasePrice != null ? String(data.purchasePrice) : null,
      storageLocation: data.storageLocation ?? null,
      notes: data.notes ?? null,
    });
  });

  await insertAuditLog(user.id, "collection.card_added", { cardId: data.cardId, quantity: data.quantity });
  revalidatePath("/collection");
  revalidatePath("/dashboard");
  return { success: true as const };
}

export async function updateQuantityAction(input: unknown) {
  const user = await requireUser();
  const data = updateQuantitySchema.parse(input);

  await withUserRLS(user.id, async (tx) => {
    await tx
      .update(userCollection)
      .set({ quantity: data.quantity, updatedAt: new Date() })
      .where(and(eq(userCollection.id, data.entryId), eq(userCollection.userId, user.id)));
  });

  revalidatePath("/collection");
  revalidatePath("/dashboard");
  return { success: true as const };
}

export async function updateEntryAction(input: unknown) {
  const user = await requireUser();
  const data = updateEntrySchema.parse(input);

  await withUserRLS(user.id, async (tx) => {
    await tx
      .update(userCollection)
      .set({
        condition: data.condition,
        language: data.language,
        isFirstEdition: data.isFirstEdition,
        isFoil: data.isFoil,
        purchasePrice: data.purchasePrice != null ? String(data.purchasePrice) : null,
        storageLocation: data.storageLocation ?? null,
        notes: data.notes ?? null,
        updatedAt: new Date(),
      })
      .where(and(eq(userCollection.id, data.entryId), eq(userCollection.userId, user.id)));
  });

  revalidatePath("/collection");
  revalidatePath("/dashboard");
  return { success: true as const };
}

export async function deleteEntryAction(input: unknown) {
  const user = await requireUser();
  const data = deleteEntrySchema.parse(input);

  await withUserRLS(user.id, async (tx) => {
    await tx
      .delete(userCollection)
      .where(and(eq(userCollection.id, data.entryId), eq(userCollection.userId, user.id)));
  });

  await insertAuditLog(user.id, "collection.card_deleted", { entryId: data.entryId });
  revalidatePath("/collection");
  revalidatePath("/dashboard");
  return { success: true as const };
}

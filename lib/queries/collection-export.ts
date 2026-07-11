import "server-only";
import { eq } from "drizzle-orm";
import { withUserRLS } from "@/lib/db/with-rls";
import { cardPrints, cards, userCollection } from "@/lib/db/schema";
import type { CollectionBackupEntry, CollectionExportRow } from "@/lib/import-export/types";

function formatDate(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : "";
}

function formatIso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

/** Only ever reads the current user's own rows — never accepts a foreign userId from client input. */
export async function getCollectionExportRows(userId: string): Promise<CollectionExportRow[]> {
  return withUserRLS(userId, async (tx) => {
    const rows = await tx
      .select({
        cardId: cards.id,
        ygoprodeckId: cards.ygoprodeckId,
        nameFr: cards.nameFr,
        nameEn: cards.name,
        setName: cardPrints.setName,
        setCode: cardPrints.setCode,
        rarity: cardPrints.setRarity,
        rarityCode: cardPrints.setRarityCode,
        language: userCollection.language,
        condition: userCollection.condition,
        quantity: userCollection.quantity,
        purchasePrice: userCollection.purchasePrice,
        purchasedAt: userCollection.purchasedAt,
        addedAt: userCollection.createdAt,
        notes: userCollection.notes,
      })
      .from(userCollection)
      .innerJoin(cards, eq(cards.id, userCollection.cardId))
      .leftJoin(cardPrints, eq(cardPrints.id, userCollection.cardPrintId))
      .where(eq(userCollection.userId, userId))
      .orderBy(userCollection.createdAt);

    return rows.map(
      (row): CollectionExportRow => ({
        cardId: row.cardId,
        ygoprodeckId: row.ygoprodeckId,
        nameFr: row.nameFr ?? "",
        nameEn: row.nameEn,
        setName: row.setName ?? "",
        setCode: row.setCode ?? "",
        rarity: row.rarity ?? "",
        rarityCode: row.rarityCode ?? "",
        language: row.language,
        condition: row.condition,
        quantity: row.quantity,
        purchasePrice: row.purchasePrice ?? "",
        currency: "EUR",
        purchasedAt: formatDate(row.purchasedAt),
        addedAt: formatDate(row.addedAt),
        notes: row.notes ?? "",
      }),
    );
  });
}

export async function getCollectionBackupEntries(userId: string): Promise<CollectionBackupEntry[]> {
  return withUserRLS(userId, async (tx) => {
    const rows = await tx
      .select({
        cardId: userCollection.cardId,
        ygoprodeckId: cards.ygoprodeckId,
        cardPrintId: userCollection.cardPrintId,
        setName: cardPrints.setName,
        setCode: cardPrints.setCode,
        setRarity: cardPrints.setRarity,
        language: userCollection.language,
        condition: userCollection.condition,
        quantity: userCollection.quantity,
        isFirstEdition: userCollection.isFirstEdition,
        isFoil: userCollection.isFoil,
        purchasePrice: userCollection.purchasePrice,
        estimatedPrice: userCollection.estimatedPrice,
        purchasedAt: userCollection.purchasedAt,
        storageLocation: userCollection.storageLocation,
        notes: userCollection.notes,
        createdAt: userCollection.createdAt,
      })
      .from(userCollection)
      .innerJoin(cards, eq(cards.id, userCollection.cardId))
      .leftJoin(cardPrints, eq(cardPrints.id, userCollection.cardPrintId))
      .where(eq(userCollection.userId, userId))
      .orderBy(userCollection.createdAt);

    return rows.map(
      (row): CollectionBackupEntry => ({
        cardId: row.cardId,
        ygoprodeckId: row.ygoprodeckId,
        cardPrintId: row.cardPrintId,
        setName: row.setName,
        setCode: row.setCode,
        setRarity: row.setRarity,
        language: row.language,
        condition: row.condition,
        quantity: row.quantity,
        isFirstEdition: row.isFirstEdition,
        isFoil: row.isFoil,
        purchasePrice: row.purchasePrice !== null ? Number(row.purchasePrice) : null,
        estimatedPrice: row.estimatedPrice !== null ? Number(row.estimatedPrice) : null,
        purchasedAt: formatIso(row.purchasedAt),
        storageLocation: row.storageLocation,
        notes: row.notes,
        createdAt: row.createdAt.toISOString(),
      }),
    );
  });
}

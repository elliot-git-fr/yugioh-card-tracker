import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { db } from "@/lib/db";
import { cardPrints, cards, userCollection } from "@/lib/db/schema";
import type { CardCandidate, PrintCandidate } from "./types";
import { duplicateKey } from "./pure-match";

export { pickPrint, duplicateKey, type ExistingEntryKey } from "./pure-match";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Queryable = Tx | typeof db;

/**
 * Resolves candidate cards for a batch of rows in a fixed, small number of
 * queries (never one query per row): one lookup by ygoprodeckId, one by
 * exact case-insensitive name/name_fr match, both using `IN`/`= ANY`.
 */
export async function resolveCardCandidatesBatch(
  tx: Queryable,
  inputs: { rowNumber: number; ygoprodeckId?: number; cardName?: string }[],
): Promise<Map<number, CardCandidate[]>> {
  const result = new Map<number, CardCandidate[]>();

  const ids = [...new Set(inputs.map((i) => i.ygoprodeckId).filter((v): v is number => v !== undefined))];
  const names = [...new Set(inputs.map((i) => i.cardName?.trim().toLowerCase()).filter((v): v is string => !!v))];

  const byId = new Map<number, CardCandidate>();
  const byName = new Map<string, CardCandidate[]>();

  if (ids.length > 0) {
    const rows = await tx
      .select({
        cardId: cards.id,
        ygoprodeckId: cards.ygoprodeckId,
        name: cards.name,
        nameFr: cards.nameFr,
        imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
      })
      .from(cards)
      .where(inArray(cards.ygoprodeckId, ids));
    for (const row of rows) {
      byId.set(row.ygoprodeckId, {
        cardId: row.cardId,
        name: row.name,
        nameFr: row.nameFr,
        imageUrlSmall: row.imageUrlSmall,
      });
    }
  }

  if (names.length > 0) {
    const rows = await tx
      .select({
        cardId: cards.id,
        name: cards.name,
        nameFr: cards.nameFr,
        imageUrlSmall: sql<string | null>`coalesce(${cards.imageUrlSmall}, ${cards.ygoprodeckImageUrlSmall})`,
      })
      .from(cards)
      .where(
        sql`lower(${cards.name}) = any(${names}) or lower(coalesce(${cards.nameFr}, '')) = any(${names})`,
      );
    for (const row of rows) {
      const candidate: CardCandidate = { cardId: row.cardId, name: row.name, nameFr: row.nameFr, imageUrlSmall: row.imageUrlSmall };
      const keys = [row.name.toLowerCase(), row.nameFr?.toLowerCase()].filter((k): k is string => !!k && names.includes(k));
      for (const key of keys) {
        const list = byName.get(key) ?? [];
        list.push(candidate);
        byName.set(key, list);
      }
    }
  }

  for (const input of inputs) {
    const candidates: CardCandidate[] = [];
    if (input.ygoprodeckId !== undefined) {
      const match = byId.get(input.ygoprodeckId);
      if (match) candidates.push(match);
    }
    if (candidates.length === 0 && input.cardName) {
      const matches = byName.get(input.cardName.trim().toLowerCase());
      if (matches) candidates.push(...matches);
    }
    result.set(input.rowNumber, candidates);
  }

  return result;
}

/** Fetches every print for a set of resolved cardIds in a single query. */
export async function resolvePrintsForCards(tx: Queryable, cardIds: string[]): Promise<Map<string, PrintCandidate[]>> {
  const map = new Map<string, PrintCandidate[]>();
  if (cardIds.length === 0) return map;

  const uniqueIds = [...new Set(cardIds)];
  const rows = await tx
    .select({
      id: cardPrints.id,
      cardId: cardPrints.cardId,
      setName: cardPrints.setName,
      setCode: cardPrints.setCode,
      setRarity: cardPrints.setRarity,
    })
    .from(cardPrints)
    .where(inArray(cardPrints.cardId, uniqueIds));

  for (const row of rows) {
    const list = map.get(row.cardId) ?? [];
    list.push({ id: row.id, setName: row.setName, setCode: row.setCode, setRarity: row.setRarity });
    map.set(row.cardId, list);
  }
  return map;
}


/**
 * Fetches every existing entry for the involved cardIds in one query, then
 * matches tuples in memory instead of one SELECT per row.
 */
export async function findExistingEntries(
  tx: Queryable,
  userId: string,
  cardIds: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (cardIds.length === 0) return map;

  const rows = await tx
    .select({
      id: userCollection.id,
      cardId: userCollection.cardId,
      cardPrintId: userCollection.cardPrintId,
      language: userCollection.language,
      condition: userCollection.condition,
    })
    .from(userCollection)
    .where(and(eq(userCollection.userId, userId), inArray(userCollection.cardId, [...new Set(cardIds)])));

  for (const row of rows) {
    map.set(duplicateKey(row), row.id);
  }
  return map;
}

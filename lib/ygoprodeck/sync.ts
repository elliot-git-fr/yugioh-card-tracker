import "server-only";
import { eq, sql as rawSql } from "drizzle-orm";
import { db } from "@/lib/db";
import { cardPrints, cards, sets, syncState } from "@/lib/db/schema";
import { fetchAllCards, fetchAllSets, fetchDbVersion } from "./client";

const SOURCE = "ygoprodeck";
const CHUNK_SIZE = 500;

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function getSyncState() {
  const [state] = await db.select().from(syncState).where(eq(syncState.source, SOURCE));
  return state ?? null;
}

export async function needsSync(): Promise<{ needed: boolean; remoteVersion: string }> {
  const remoteVersion = await fetchDbVersion();
  const state = await getSyncState();
  return { needed: state?.lastVersion !== remoteVersion, remoteVersion };
}

/**
 * Full metadata sync: sets, cards, card_prints. Images are intentionally
 * NOT fetched here — see mirror-images.ts, which mirrors them in small
 * batches across multiple invocations so a single cron run never has to
 * download 10k+ images before returning.
 */
export async function syncCardDatabase(remoteVersion: string) {
  const [ygoSets, ygoCards] = await Promise.all([fetchAllSets(), fetchAllCards()]);

  const setReleaseDateByName = new Map<string, Date | null>();
  for (const s of ygoSets) {
    setReleaseDateByName.set(s.set_name, s.tcg_date ? new Date(s.tcg_date) : null);
  }

  for (const batch of chunk(ygoSets, CHUNK_SIZE)) {
    await db
      .insert(sets)
      .values(
        batch.map((s) => ({
          name: s.set_name,
          code: s.set_code,
          numberOfCards: s.num_of_cards ?? null,
          releaseDate: s.tcg_date ? new Date(s.tcg_date) : null,
        })),
      )
      .onConflictDoUpdate({
        target: sets.code,
        set: {
          name: rawSql`excluded.name`,
          numberOfCards: rawSql`excluded.number_of_cards`,
          releaseDate: rawSql`excluded.release_date`,
        },
      });
  }

  let cardCount = 0;
  const cardIdByYgoId = new Map<number, string>();
  for (const batch of chunk(ygoCards, CHUNK_SIZE)) {
    const rows = await db
      .insert(cards)
      .values(
        batch.map((c) => {
          const image = c.card_images?.[0];
          return {
            ygoprodeckId: c.id,
            name: c.name,
            type: c.type,
            frameType: c.frameType ?? null,
            description: c.desc ?? null,
            race: c.race ?? null,
            attribute: c.attribute ?? null,
            archetype: c.archetype ?? null,
            atk: c.atk ?? null,
            def: c.def ?? null,
            level: c.level ?? null,
            ygoprodeckImageUrl: image?.image_url ?? null,
            ygoprodeckImageUrlSmall: image?.image_url_small ?? null,
            rawData: c,
            updatedAt: new Date(),
          };
        }),
      )
      .onConflictDoUpdate({
        target: cards.ygoprodeckId,
        set: {
          name: rawSql`excluded.name`,
          type: rawSql`excluded.type`,
          frameType: rawSql`excluded.frame_type`,
          description: rawSql`excluded.description`,
          race: rawSql`excluded.race`,
          attribute: rawSql`excluded.attribute`,
          archetype: rawSql`excluded.archetype`,
          atk: rawSql`excluded.atk`,
          def: rawSql`excluded.def`,
          level: rawSql`excluded.level`,
          // NOTE: ygoprodeck_image_url(_small) intentionally NOT overwritten
          // here — if the source image moves, we keep serving the last
          // mirrored copy until the mirror job explicitly refreshes it.
          rawData: rawSql`excluded.raw_data`,
          updatedAt: rawSql`excluded.updated_at`,
        },
      })
      .returning({ id: cards.id, ygoprodeckId: cards.ygoprodeckId });

    for (const row of rows) cardIdByYgoId.set(row.ygoprodeckId, row.id);
    cardCount += batch.length;
  }

  let printCount = 0;
  const printRows = ygoCards.flatMap((c) => {
    const cardId = cardIdByYgoId.get(c.id);
    if (!cardId || !c.card_sets) return [];
    return c.card_sets.map((s) => ({
      cardId,
      setName: s.set_name,
      setCode: s.set_code,
      setRarity: s.set_rarity ?? null,
      setRarityCode: s.set_rarity_code ?? null,
      setPrice: s.set_price ?? null,
      tcgDate: setReleaseDateByName.get(s.set_name) ?? null,
      updatedAt: new Date(),
    }));
  });

  for (const batch of chunk(printRows, CHUNK_SIZE)) {
    await db
      .insert(cardPrints)
      .values(batch)
      .onConflictDoUpdate({
        target: [cardPrints.cardId, cardPrints.setCode, cardPrints.setRarityCode],
        set: {
          setName: rawSql`excluded.set_name`,
          setRarity: rawSql`excluded.set_rarity`,
          setPrice: rawSql`excluded.set_price`,
          tcgDate: rawSql`excluded.tcg_date`,
          updatedAt: rawSql`excluded.updated_at`,
        },
      });
    printCount += batch.length;
  }

  await db
    .insert(syncState)
    .values({ source: SOURCE, lastVersion: remoteVersion, lastSyncedAt: new Date() })
    .onConflictDoUpdate({
      target: syncState.source,
      set: { lastVersion: rawSql`excluded.last_version`, lastSyncedAt: rawSql`excluded.last_synced_at` },
    });

  return { cardCount, printCount, setCount: ygoSets.length };
}

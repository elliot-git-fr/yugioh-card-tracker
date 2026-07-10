import "server-only";
import { eq, sql as rawSql } from "drizzle-orm";
import { db } from "@/lib/db";
import { cardPrints, cards, sets, syncState } from "@/lib/db/schema";
import { fetchAllCards, fetchAllCardsFr, fetchAllSets, fetchDbVersion } from "./client";

const SOURCE = "ygoprodeck";
const CHUNK_SIZE = 500;

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * A single `INSERT ... ON CONFLICT DO UPDATE` statement errors
 * (`21000 ON CONFLICT DO UPDATE command cannot affect row a second time`)
 * if two rows in the same statement target the same conflict key.
 * YGOPRODeck's source data does contain such collisions, so every batch of
 * rows we upsert is deduplicated by its natural key first — last occurrence
 * wins, matching the "latest data wins" semantics `onConflictDoUpdate`
 * already has across separate statements/runs.
 */
function dedupeByKey<T>(rows: T[], keyOf: (row: T) => string): T[] {
  const byKey = new Map<string, T>();
  for (const row of rows) byKey.set(keyOf(row), row);
  return [...byKey.values()];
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
  const [ygoSets, ygoCards, ygoCardsFr] = await Promise.all([
    fetchAllSets(),
    fetchAllCards(),
    fetchAllCardsFr(),
  ]);

  // ~81% coverage at last check — cards absent here have no French
  // translation and keep nameFr/descriptionFr as NULL (UI falls back to
  // English, see components/card-name.tsx and components/card-description.tsx).
  const frById = new Map(ygoCardsFr.map((c) => [c.id, c]));

  const setReleaseDateByName = new Map<string, Date | null>();
  for (const s of ygoSets) {
    setReleaseDateByName.set(s.set_name, s.tcg_date ? new Date(s.tcg_date) : null);
  }

  // `set_code` is NOT a unique business key in YGOPRODeck's data (e.g.
  // "CT10" is shared by "2013 Collectible Tins Wave 1" and "Wave 2", "ABPF"
  // by "Absolute Powerforce" and its Sneak Peek / Special Edition variants
  // — 137 of the ~1021 sets share a code with at least one other set).
  // `set_name` is verified unique across the full dataset and is the
  // conflict target below.
  const dedupedSets = dedupeByKey(ygoSets, (s) => s.set_name);

  for (const batch of chunk(dedupedSets, CHUNK_SIZE)) {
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
        target: sets.name,
        set: {
          code: rawSql`excluded.code`,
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
          const fr = frById.get(c.id);
          return {
            ygoprodeckId: c.id,
            name: c.name,
            nameFr: fr?.name ?? null,
            type: c.type,
            frameType: c.frameType ?? null,
            description: c.desc ?? null,
            descriptionFr: fr?.desc ?? null,
            race: c.race ?? null,
            attribute: c.attribute ?? null,
            archetype: c.archetype ?? null,
            atk: c.atk ?? null,
            def: c.def ?? null,
            level: c.level ?? null,
            linkVal: c.linkval ?? null,
            linkMarkers: c.linkmarkers ?? null,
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
          nameFr: rawSql`excluded.name_fr`,
          type: rawSql`excluded.type`,
          frameType: rawSql`excluded.frame_type`,
          description: rawSql`excluded.description`,
          descriptionFr: rawSql`excluded.description_fr`,
          race: rawSql`excluded.race`,
          attribute: rawSql`excluded.attribute`,
          archetype: rawSql`excluded.archetype`,
          atk: rawSql`excluded.atk`,
          def: rawSql`excluded.def`,
          level: rawSql`excluded.level`,
          linkVal: rawSql`excluded.link_val`,
          linkMarkers: rawSql`excluded.link_markers`,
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
  const rawPrintRows = ygoCards.flatMap((c) => {
    const cardId = cardIdByYgoId.get(c.id);
    if (!cardId || !c.card_sets) return [];
    return c.card_sets.map((s) => ({
      cardId,
      setName: s.set_name,
      setCode: s.set_code,
      // Never null: this column is part of the natural key below, and
      // set_rarity is NOT NULL DEFAULT '' at the DB level. A NULL here
      // would silently defeat ON CONFLICT matching (two NULLs are never
      // "equal" in Postgres), letting duplicate print rows pile up on
      // every sync instead of upserting them.
      setRarity: s.set_rarity ?? "",
      setRarityCode: s.set_rarity_code ?? null,
      setPrice: s.set_price ?? null,
      tcgDate: setReleaseDateByName.get(s.set_name) ?? null,
      updatedAt: new Date(),
    }));
  });

  // Natural key is (cardId, setCode, setName, setRarity) — set_rarity_code
  // is excluded from the key: it's blank for ~3% of prints, including cases
  // where two genuinely different rarity labels share the same blank code
  // (e.g. "Iron Knight of Revolution" in 2017-EN002 has both "Extra Secret"
  // and "Extra Secret Rare" rows, both with an empty set_rarity_code).
  const printRows = dedupeByKey(
    rawPrintRows,
    (r) => `${r.cardId} ${r.setCode} ${r.setName} ${r.setRarity}`,
  );

  for (const batch of chunk(printRows, CHUNK_SIZE)) {
    await db
      .insert(cardPrints)
      .values(batch)
      .onConflictDoUpdate({
        target: [cardPrints.cardId, cardPrints.setCode, cardPrints.setName, cardPrints.setRarity],
        set: {
          setRarityCode: rawSql`excluded.set_rarity_code`,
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

  return { cardCount, printCount, setCount: dedupedSets.length };
}

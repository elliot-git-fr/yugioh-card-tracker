import "server-only";

const BASE_URL = "https://db.ygoprodeck.com/api/v7";

export type YgoCardSet = {
  set_name: string;
  set_code: string;
  set_rarity?: string;
  set_rarity_code?: string;
  set_price?: string;
};

export type YgoCardImage = {
  id: number;
  image_url: string;
  image_url_small: string;
  image_url_cropped?: string;
};

export type YgoCard = {
  id: number;
  name: string;
  type: string;
  frameType?: string;
  desc?: string;
  race?: string;
  attribute?: string;
  archetype?: string;
  atk?: number;
  def?: number;
  level?: number;
  // Link Monsters only: `level` is always 0 for them, the real rating is
  // `linkval`, with `linkmarkers` giving the arrow directions.
  linkval?: number;
  linkmarkers?: string[];
  card_sets?: YgoCardSet[];
  card_images?: YgoCardImage[];
};

/** Shape of a `?language=fr` card — only `name`/`desc` are actually translated. */
export type YgoCardFr = {
  id: number;
  name: string;
  name_en?: string;
  desc?: string;
};

export type YgoSet = {
  set_name: string;
  set_code: string;
  num_of_cards?: number;
  tcg_date?: string;
};

export async function fetchDbVersion(): Promise<string> {
  const res = await fetch(`${BASE_URL}/checkDBVer.php`, { cache: "no-store" });
  if (!res.ok) throw new Error(`checkDBVer.php failed: ${res.status}`);
  const [info] = (await res.json()) as { database_version: string; last_update: string }[];
  return info.database_version;
}

export async function fetchAllCards(): Promise<YgoCard[]> {
  const res = await fetch(`${BASE_URL}/cardinfo.php`, { cache: "no-store" });
  if (!res.ok) throw new Error(`cardinfo.php failed: ${res.status}`);
  const { data } = (await res.json()) as { data: YgoCard[] };
  return data;
}

/**
 * French card metadata. YGOPRODeck only covers ~81% of cards in French
 * (verified against the live API — 11,661 / 14,445 at last check); cards
 * missing from this response simply have no French translation and must
 * fall back to English in the UI.
 */
export async function fetchAllCardsFr(): Promise<YgoCardFr[]> {
  const res = await fetch(`${BASE_URL}/cardinfo.php?language=fr`, { cache: "no-store" });
  if (!res.ok) throw new Error(`cardinfo.php?language=fr failed: ${res.status}`);
  const { data } = (await res.json()) as { data: YgoCardFr[] };
  return data;
}

export async function fetchAllSets(): Promise<YgoSet[]> {
  const res = await fetch(`${BASE_URL}/cardsets.php`, { cache: "no-store" });
  if (!res.ok) throw new Error(`cardsets.php failed: ${res.status}`);
  return (await res.json()) as YgoSet[];
}

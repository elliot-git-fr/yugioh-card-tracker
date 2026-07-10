export type MonsterLevelKind = "level" | "rank" | "link" | null;

/**
 * YGOPRODeck overloads a single `level` field: Normal/Effect monsters store
 * their real level there, XYZ monsters store their Rank there too (no
 * separate `rank` field), and Link Monsters always report `level: 0`
 * (meaningless) with the real rating in `linkVal`. This resolves which
 * label applies from the card's `type` string.
 */
export function getMonsterLevelKind(type: string): MonsterLevelKind {
  if (!type.includes("Monster")) return null;
  if (type.includes("Link")) return "link";
  if (type.includes("XYZ")) return "rank";
  return "level";
}

export function isMonsterCard(type: string): boolean {
  return type.includes("Monster");
}

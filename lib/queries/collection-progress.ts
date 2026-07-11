import "server-only";
import { eq, ilike, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { withUserRLS } from "@/lib/db/with-rls";
import { cardPrints, userCollection } from "@/lib/db/schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type SetProgressRow = {
  setName: string;
  totalCards: number;
  ownedCards: number;
  percent: number;
};

export type SetProgressQuery = {
  search?: string;
  sortBy: "name" | "percent" | "owned" | "total";
  sortDir: "asc" | "desc";
  page: number;
  pageSize: number;
};

/**
 * A card counts as "owned" within a set if the user has ANY user_collection
 * entry for that card, regardless of which print they logged (including
 * entries added without picking a specific print, cardPrintId = null). This
 * matches the collection's global ownership rule rather than requiring the
 * user to have logged a copy from that exact set/print.
 */
export function buildSetStatsSubquery(tx: Tx, userId: string) {
  const ownedCardIds = tx
    .select({ cardId: userCollection.cardId })
    .from(userCollection)
    .where(eq(userCollection.userId, userId))
    .groupBy(userCollection.cardId)
    .as("owned_card_ids");

  return tx
    .select({
      setName: cardPrints.setName,
      totalCards: sql<number>`count(distinct ${cardPrints.cardId})`.as("total_cards"),
      ownedCards: sql<number>`count(distinct ${ownedCardIds.cardId})`.as("owned_cards"),
    })
    .from(cardPrints)
    .leftJoin(ownedCardIds, eq(ownedCardIds.cardId, cardPrints.cardId))
    .groupBy(cardPrints.setName)
    .as("set_stats");
}

export async function getSetProgressPage(
  userId: string,
  query: SetProgressQuery,
): Promise<{ rows: SetProgressRow[]; total: number; page: number; pageSize: number }> {
  return withUserRLS(userId, async (tx) => {
    const setStats = buildSetStatsSubquery(tx, userId);
    const percentSql = sql<number>`round(${setStats.ownedCards}::numeric / nullif(${setStats.totalCards}, 0) * 100)`;
    const where: SQL | undefined = query.search ? ilike(setStats.setName, `%${query.search}%`) : undefined;

    const orderExpr = {
      name: setStats.setName,
      percent: percentSql,
      owned: setStats.ownedCards,
      total: setStats.totalCards,
    }[query.sortBy];
    const orderBy = query.sortDir === "asc" ? sql`${orderExpr} asc nulls last` : sql`${orderExpr} desc nulls last`;

    const [rows, [{ count }]] = await Promise.all([
      tx
        .select({
          setName: setStats.setName,
          totalCards: setStats.totalCards,
          ownedCards: setStats.ownedCards,
          percent: percentSql,
        })
        .from(setStats)
        .where(where)
        .orderBy(orderBy)
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      tx.select({ count: sql<number>`count(*)::int` }).from(setStats).where(where),
    ]);

    return { rows, total: count, page: query.page, pageSize: query.pageSize };
  });
}

export type DashboardSetInsights = {
  topSets: SetProgressRow[];
  mostCompletedSet: SetProgressRow | null;
  leastCompletedSet: SetProgressRow | null;
};

/**
 * The dashboard needs the top N sets by completion AND the single
 * most/least completed set — all three used to be derived from separate
 * queries (some in this module, some duplicated inside getHallOfFame),
 * each re-running the same full card_prints aggregation (~44k rows) to get
 * there. This runs that aggregation exactly once (one round trip) and
 * derives every insight from the resulting ~1000-row in-memory set list,
 * which is cheap to sort/filter in JS.
 */
export async function getDashboardSetInsights(userId: string, topLimit: number): Promise<DashboardSetInsights> {
  return withUserRLS(userId, async (tx) => {
    const setStats = buildSetStatsSubquery(tx, userId);
    const percentSql = sql<number>`round(${setStats.ownedCards}::numeric / nullif(${setStats.totalCards}, 0) * 100)`;

    const allSets = await tx
      .select({
        setName: setStats.setName,
        totalCards: setStats.totalCards,
        ownedCards: setStats.ownedCards,
        percent: percentSql,
      })
      .from(setStats);

    const topSets = [...allSets].sort((a, b) => b.percent - a.percent).slice(0, topLimit);
    const startedSets = allSets.filter((s) => s.ownedCards > 0);
    const mostCompletedSet = startedSets.length
      ? startedSets.reduce((best, s) => (s.percent > best.percent ? s : best))
      : null;
    const leastCompletedSet = startedSets.length
      ? startedSets.reduce((worst, s) => (s.percent < worst.percent ? s : worst))
      : null;

    return { topSets, mostCompletedSet, leastCompletedSet };
  });
}

export async function getSetProgressSummary(userId: string, setName: string): Promise<SetProgressRow | null> {
  return withUserRLS(userId, async (tx) => {
    const setStats = buildSetStatsSubquery(tx, userId);
    const percentSql = sql<number>`round(${setStats.ownedCards}::numeric / nullif(${setStats.totalCards}, 0) * 100)`;

    const [row] = await tx
      .select({
        setName: setStats.setName,
        totalCards: setStats.totalCards,
        ownedCards: setStats.ownedCards,
        percent: percentSql,
      })
      .from(setStats)
      .where(eq(setStats.setName, setName))
      .limit(1);

    return row ?? null;
  });
}

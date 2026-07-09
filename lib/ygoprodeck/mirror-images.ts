import "server-only";
import { eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { cards } from "@/lib/db/schema";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "card-images";
const BATCH_SIZE = 200;
const CONCURRENCY = 8;

type AdminClient = ReturnType<typeof createAdminClient>;
type PendingCard = {
  id: string;
  ygoprodeckId: number;
  ygoprodeckImageUrl: string | null;
  ygoprodeckImageUrlSmall: string | null;
};

async function ensureBucket(admin: AdminClient) {
  const { data } = await admin.storage.getBucket(BUCKET);
  if (data) return;
  const { error } = await admin.storage.createBucket(BUCKET, { public: true });
  // Ignore the race where another concurrent invocation created it first.
  if (error && !error.message.toLowerCase().includes("already exists")) {
    throw error;
  }
}

async function mirrorOne(admin: AdminClient, card: PendingCard) {
  if (!card.ygoprodeckImageUrl) {
    await db.update(cards).set({ imageMirroredAt: new Date() }).where(eq(cards.id, card.id));
    return;
  }

  const fullRes = await fetch(card.ygoprodeckImageUrl);
  if (!fullRes.ok) throw new Error(`image fetch failed for card ${card.ygoprodeckId}`);

  const fullPath = `cards/${card.ygoprodeckId}.jpg`;
  const { error: fullError } = await admin.storage
    .from(BUCKET)
    .upload(fullPath, await fullRes.arrayBuffer(), { contentType: "image/jpeg", upsert: true });
  if (fullError) throw fullError;
  const imageUrl = admin.storage.from(BUCKET).getPublicUrl(fullPath).data.publicUrl;

  let imageUrlSmall: string | null = null;
  if (card.ygoprodeckImageUrlSmall) {
    const smallRes = await fetch(card.ygoprodeckImageUrlSmall);
    if (smallRes.ok) {
      const smallPath = `cards_small/${card.ygoprodeckId}.jpg`;
      const { error: smallError } = await admin.storage
        .from(BUCKET)
        .upload(smallPath, await smallRes.arrayBuffer(), { contentType: "image/jpeg", upsert: true });
      if (!smallError) {
        imageUrlSmall = admin.storage.from(BUCKET).getPublicUrl(smallPath).data.publicUrl;
      }
    }
  }

  await db
    .update(cards)
    .set({ imageUrl, imageUrlSmall, imageMirroredAt: new Date() })
    .where(eq(cards.id, card.id));
}

/**
 * Mirrors one batch of not-yet-mirrored card images into Supabase Storage.
 * Call repeatedly (cron + manual admin trigger) until it reports 0
 * processed/failed — see the image mirroring strategy in the project plan
 * for why this is batched instead of done in one pass.
 */
export async function mirrorNextImageBatch(): Promise<{ processed: number; failed: number; remaining: number }> {
  const admin = createAdminClient();
  await ensureBucket(admin);

  const pending: PendingCard[] = await db
    .select({
      id: cards.id,
      ygoprodeckId: cards.ygoprodeckId,
      ygoprodeckImageUrl: cards.ygoprodeckImageUrl,
      ygoprodeckImageUrlSmall: cards.ygoprodeckImageUrlSmall,
    })
    .from(cards)
    .where(isNull(cards.imageMirroredAt))
    .limit(BATCH_SIZE);

  let processed = 0;
  let failed = 0;

  for (let i = 0; i < pending.length; i += CONCURRENCY) {
    const slice = pending.slice(i, i + CONCURRENCY);
    const results = await Promise.allSettled(slice.map((c) => mirrorOne(admin, c)));
    for (const result of results) {
      if (result.status === "fulfilled") processed++;
      else failed++;
    }
  }

  const remaining = await db.$count(cards, isNull(cards.imageMirroredAt));

  return { processed, failed, remaining };
}

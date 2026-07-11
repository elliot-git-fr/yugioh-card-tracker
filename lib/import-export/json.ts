import { collectionBackupSchema } from "@/lib/validations/import-export";
import { BACKUP_VERSION, type CollectionBackup, type CollectionBackupEntry } from "./types";

export function isSupportedBackupVersion(version: number): boolean {
  return version === BACKUP_VERSION;
}

export function buildBackupJson(params: { locale: string; entries: CollectionBackupEntry[] }): CollectionBackup {
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    app: "yugioh-card-tracker",
    locale: params.locale,
    collection: params.entries,
  };
}

export function stringifyBackupJson(backup: CollectionBackup): string {
  return JSON.stringify(backup, null, 2);
}

/** Throws if the JSON isn't valid, well-formed, or a supported backup version. */
export function parseBackupJson(text: string): CollectionBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("invalid_json");
  }
  const parsed = collectionBackupSchema.parse(raw);
  if (!isSupportedBackupVersion(parsed.version)) {
    throw new Error("unsupported_version");
  }
  return parsed;
}

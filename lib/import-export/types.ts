export const IMPORT_SOURCE_FORMATS = ["app-csv", "app-json", "generic-csv"] as const;
export type ImportSourceFormat = (typeof IMPORT_SOURCE_FORMATS)[number];

export const ROW_STATUSES = ["ready", "ambiguous", "invalid", "duplicate", "ignored"] as const;
export type RowStatus = (typeof ROW_STATUSES)[number];

export const DUPLICATE_STRATEGIES = ["merge", "skip", "replace"] as const;
export type DuplicateStrategy = (typeof DUPLICATE_STRATEGIES)[number];

// Column-mapping targets offered for a generic (non-app) CSV.
export const MAPPABLE_FIELDS = [
  "cardName",
  "ygoprodeckId",
  "setName",
  "setCode",
  "rarity",
  "language",
  "condition",
  "quantity",
  "purchasePrice",
  "notes",
] as const;
export type MappableField = (typeof MAPPABLE_FIELDS)[number];

/** mappable field -> source CSV header name (as picked by the user or auto-detected) */
export type ColumnMapping = Partial<Record<MappableField, string>>;

export type CardCandidate = {
  cardId: string;
  name: string;
  nameFr: string | null;
  imageUrlSmall: string | null;
};

export type PrintCandidate = {
  id: string;
  setName: string;
  setCode: string;
  setRarity: string;
};

export type AnalyzedRowInput = {
  cardName?: string;
  ygoprodeckId?: number;
  setName?: string;
  setCode?: string;
  rarity?: string;
  language?: string;
  condition?: string;
  quantity?: number;
  purchasePrice?: number | null;
  purchasedAt?: string | null;
  notes?: string | null;
  // Only ever populated from a JSON backup — the CSV formats don't carry
  // these fields (see the CSV column list), so they default to false/null.
  isFirstEdition?: boolean;
  isFoil?: boolean;
  estimatedPrice?: number | null;
  storageLocation?: string | null;
};

export type ResolvedValues = {
  quantity: number;
  condition: string;
  language: string;
  purchasePrice: number | null;
  purchasedAt: string | null;
  isFirstEdition: boolean;
  isFoil: boolean;
  estimatedPrice: number | null;
  storageLocation: string | null;
  notes: string | null;
};

export type AnalyzedRow = {
  rowNumber: number;
  status: RowStatus;
  message?: string;
  input: AnalyzedRowInput;
  cardId?: string;
  cardCandidates?: CardCandidate[];
  cardPrintId?: string | null;
  printCandidates?: PrintCandidate[];
  resolved?: ResolvedValues;
  duplicateOfEntryId?: string;
};

export type AnalysisSummary = {
  totalRows: number;
  ready: number;
  ambiguous: number;
  invalid: number;
  duplicate: number;
  ignored: number;
};

export type ImportReport = {
  imported: number;
  merged: number;
  replaced: number;
  skipped: number;
  failed: number;
  errors: { rowNumber: number; message: string }[];
};

/** One line of the app's own CSV export — also the shape read back on re-import. */
export type CollectionExportRow = {
  cardId: string;
  ygoprodeckId: number;
  nameFr: string;
  nameEn: string;
  setName: string;
  setCode: string;
  rarity: string;
  rarityCode: string;
  language: string;
  condition: string;
  quantity: number;
  purchasePrice: string;
  currency: string;
  purchasedAt: string;
  addedAt: string;
  notes: string;
};

export const BACKUP_VERSION = 1;

export type CollectionBackupEntry = {
  cardId: string;
  ygoprodeckId: number;
  cardPrintId: string | null;
  setName: string | null;
  setCode: string | null;
  setRarity: string | null;
  language: string;
  condition: string;
  quantity: number;
  isFirstEdition: boolean;
  isFoil: boolean;
  purchasePrice: number | null;
  estimatedPrice: number | null;
  purchasedAt: string | null;
  storageLocation: string | null;
  notes: string | null;
  createdAt: string;
};

export type CollectionBackup = {
  version: number;
  exportedAt: string;
  app: "yugioh-card-tracker";
  locale: string;
  collection: CollectionBackupEntry[];
};

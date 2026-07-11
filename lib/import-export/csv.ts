// Minimal, dependency-free CSV engine (RFC 4180-ish). Hand-rolled rather
// than pulling in a library so the escaping/parsing rules are fully under
// our control and unit-testable — this is the one part of the app that
// handles untrusted, user-uploaded file content.

export const CSV_DELIMITER = ",";
const BOM = "﻿";

// The app's own CSV export header row, in this exact order. Import detects
// an "app-csv" file by comparing headers to this constant (see
// lib/import-export/extract.ts) instead of guessing from content.
export const APP_CSV_HEADERS = [
  "cardId",
  "ygoprodeckId",
  "nameFr",
  "nameEn",
  "setName",
  "setCode",
  "rarity",
  "rarityCode",
  "language",
  "condition",
  "quantity",
  "purchasePrice",
  "currency",
  "purchasedAt",
  "addedAt",
  "notes",
] as const;

export function isAppCsvHeaders(headers: string[]): boolean {
  if (headers.length !== APP_CSV_HEADERS.length) return false;
  return APP_CSV_HEADERS.every((header, i) => headers[i] === header);
}

/** Prefixed to prevent Excel/Sheets from interpreting the file as ASCII. */
export function withBom(content: string): string {
  return content.startsWith(BOM) ? content : BOM + content;
}

export function stripBom(content: string): string {
  return content.startsWith(BOM) ? content.slice(1) : content;
}

/**
 * Neutralizes CSV/formula injection: a field starting with =, +, -, or @ is
 * interpreted as a formula by Excel/Sheets when the file is opened. A
 * leading apostrophe forces plain-text interpretation without changing the
 * visible value in a spreadsheet, while keeping the raw exported value
 * intact for round-trip re-import (the app's own CSV parser strips it back
 * off — see `sanitizeFormulaPrefix`).
 */
export function neutralizeFormula(value: string): string {
  if (/^[=+\-@]/.test(value)) return `'${value}`;
  return value;
}

function needsQuoting(field: string): boolean {
  return field.includes(CSV_DELIMITER) || field.includes('"') || field.includes("\n") || field.includes("\r");
}

export function stringifyCsvField(value: string): string {
  const withNeutralized = neutralizeFormula(value);
  if (!needsQuoting(withNeutralized)) return withNeutralized;
  return `"${withNeutralized.replace(/"/g, '""')}"`;
}

export function stringifyCsvRow(fields: string[]): string {
  return fields.map(stringifyCsvField).join(CSV_DELIMITER);
}

export function stringifyCsv(headers: string[], rows: string[][]): string {
  const lines = [stringifyCsvRow(headers), ...rows.map(stringifyCsvRow)];
  return withBom(lines.join("\r\n") + "\r\n");
}

export type ParsedCsv = {
  headers: string[];
  rows: Record<string, string>[];
};

/**
 * Parses raw CSV text into a header row + array of header->value records.
 * Handles quoted fields, embedded delimiters/newlines inside quotes, and
 * escaped ("") quotes. Tolerates both \n and \r\n line endings.
 */
export function parseCsv(text: string): ParsedCsv {
  const input = stripBom(text);
  const table: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  function endField() {
    row.push(field);
    field = "";
  }
  function endRow() {
    endField();
    table.push(row);
    row = [];
  }

  while (i < input.length) {
    const char = input[i];

    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += char;
      i += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (char === CSV_DELIMITER) {
      endField();
      i += 1;
      continue;
    }
    if (char === "\r") {
      if (input[i + 1] === "\n") i += 1;
      endRow();
      i += 1;
      continue;
    }
    if (char === "\n") {
      endRow();
      i += 1;
      continue;
    }
    field += char;
    i += 1;
  }

  // Flush the last field/row if the file doesn't end with a newline.
  if (field.length > 0 || row.length > 0) endRow();

  const nonEmpty = table.filter((r) => !(r.length === 1 && r[0] === ""));
  if (nonEmpty.length === 0) return { headers: [], rows: [] };

  const headers = nonEmpty[0].map((h) => h.trim());
  const rows = nonEmpty.slice(1).map((values) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = values[idx] ?? "";
    });
    return record;
  });

  return { headers, rows };
}

import { describe, expect, it } from "vitest";
import { neutralizeFormula, parseCsv, stringifyCsv, stringifyCsvField, stringifyCsvRow, stripBom, withBom } from "./csv";

describe("neutralizeFormula", () => {
  it("prefixes values starting with =, +, -, @ with an apostrophe", () => {
    expect(neutralizeFormula("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(neutralizeFormula("+1234")).toBe("'+1234");
    expect(neutralizeFormula("-1234")).toBe("'-1234");
    expect(neutralizeFormula("@SUM(1)")).toBe("'@SUM(1)");
  });

  it("leaves normal text untouched", () => {
    expect(neutralizeFormula("Dark Magician")).toBe("Dark Magician");
    expect(neutralizeFormula("")).toBe("");
  });

  it("does not neutralize a value that merely contains one of the characters", () => {
    expect(neutralizeFormula("price = 10")).toBe("price = 10");
  });
});

describe("stringifyCsvField", () => {
  it("quotes fields containing the delimiter, quotes, or newlines", () => {
    expect(stringifyCsvField("a,b")).toBe('"a,b"');
    expect(stringifyCsvField('say "hi"')).toBe('"say ""hi"""');
    expect(stringifyCsvField("line1\nline2")).toBe('"line1\nline2"');
  });

  it("leaves plain fields unquoted", () => {
    expect(stringifyCsvField("Dark Magician")).toBe("Dark Magician");
  });

  it("neutralizes formula injection even when quoting is otherwise unnecessary", () => {
    expect(stringifyCsvField("=cmd")).toBe("'=cmd");
  });

  it("quotes and neutralizes together when both apply", () => {
    expect(stringifyCsvField("=A1,B1")).toBe('"\'=A1,B1"');
  });
});

describe("stringifyCsvRow / stringifyCsv", () => {
  it("joins fields with a comma", () => {
    expect(stringifyCsvRow(["a", "b", "c"])).toBe("a,b,c");
  });

  it("produces a BOM-prefixed, CRLF-terminated document", () => {
    const csv = stringifyCsv(["name", "qty"], [["Dark Magician", "1"]]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain("\r\n");
  });
});

describe("withBom / stripBom", () => {
  it("adds a BOM once", () => {
    const once = withBom("hello");
    expect(withBom(once)).toBe(once);
  });

  it("strips a leading BOM", () => {
    expect(stripBom("﻿hello")).toBe("hello");
    expect(stripBom("hello")).toBe("hello");
  });
});

describe("parseCsv", () => {
  it("parses a simple CSV into header->value records", () => {
    const { headers, rows } = parseCsv("name,qty\nDark Magician,3\n");
    expect(headers).toEqual(["name", "qty"]);
    expect(rows).toEqual([{ name: "Dark Magician", qty: "3" }]);
  });

  it("handles quoted fields with embedded commas and newlines", () => {
    const csv = 'name,notes\n"Dark Magician","Great card, own two copies\nkeep safe"\n';
    const { rows } = parseCsv(csv);
    expect(rows[0].notes).toBe("Great card, own two copies\nkeep safe");
  });

  it("handles escaped double quotes inside a quoted field", () => {
    const csv = 'name,notes\n"Elegant Egotist","She said ""hello"""\n';
    const { rows } = parseCsv(csv);
    expect(rows[0].notes).toBe('She said "hello"');
  });

  it("strips a leading BOM before parsing", () => {
    const { headers } = parseCsv("﻿name,qty\nDark Magician,1\n");
    expect(headers).toEqual(["name", "qty"]);
  });

  it("tolerates CRLF line endings", () => {
    const { rows } = parseCsv("name,qty\r\nDark Magician,1\r\n");
    expect(rows).toEqual([{ name: "Dark Magician", qty: "1" }]);
  });

  it("round-trips accented names and multiline notes", () => {
    const original = stringifyCsv(
      ["name", "notes"],
      [["Déesse", "Ligne 1\nLigne 2, avec virgule"]],
    );
    const { rows } = parseCsv(original);
    expect(rows[0]).toEqual({ name: "Déesse", notes: "Ligne 1\nLigne 2, avec virgule" });
  });

  it("returns an empty result for an empty string", () => {
    expect(parseCsv("")).toEqual({ headers: [], rows: [] });
  });
});

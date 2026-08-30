import { describe, expect, it } from "vitest";
import { toCsv, parseCsv } from "@/lib/csv";

describe("csv", () => {
  it("round-trips simple rows", () => {
    const rows = [
      ["assetClass", "symbol", "name"],
      ["STOCK", "AAPL", "Apple Inc."],
    ];
    const csv = toCsv(rows);
    expect(parseCsv(csv)).toEqual(rows);
  });

  it("escapes and parses fields containing commas and quotes", () => {
    const rows = [["STOCK", "AAPL", 'Note with, comma and "quotes"']];
    const csv = toCsv(rows);
    const parsed = parseCsv(csv);
    expect(parsed).toEqual(rows);
  });

  it("parses CRLF and LF line endings the same way", () => {
    const crlf = "a,b\r\nc,d";
    const lf = "a,b\nc,d";
    expect(parseCsv(crlf)).toEqual(parseCsv(lf));
  });

  it("skips blank lines", () => {
    const csv = "a,b\n\nc,d\n";
    expect(parseCsv(csv)).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });
});

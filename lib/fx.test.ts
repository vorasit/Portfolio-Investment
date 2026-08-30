import { describe, expect, it } from "vitest";
import { convert } from "@/lib/fx";

describe("convert", () => {
  it("returns the amount unchanged when currencies match", () => {
    expect(convert(100, "USD", "USD", {})).toBe(100);
  });

  it("divides by the quoted rate to convert into the target currency", () => {
    // 1 USD = 35 THB, so 3500 THB -> 100 USD
    const rates = { USD: 1, THB: 35 };
    expect(convert(3500, "THB", "USD", rates)).toBeCloseTo(100, 5);
  });

  it("returns null when no rate is available", () => {
    expect(convert(100, "XYZ", "USD", { USD: 1 })).toBeNull();
  });

  it("returns null for a non-positive rate", () => {
    expect(convert(100, "THB", "USD", { THB: 0 })).toBeNull();
  });
});

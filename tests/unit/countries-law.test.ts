import { describe, expect, test } from "vitest";
import { aggregateCountries, countryFlag, countryName, normalizeCountry } from "@/lib/countries";

/* ============================================================
   THE COUNTRIES OF THE ROOM — the honest geography law:
   a country exists only when a hand says it, in exactly the two
   letters the world agrees on. Everything else is refused.
   ============================================================ */

describe("normalizeCountry — the two-letter law", () => {
  test("accepts real ISO codes and folds case", () => {
    expect(normalizeCountry("NG")).toBe("NG");
    expect(normalizeCountry("ng")).toBe("NG");
    expect(normalizeCountry(" ng ")).toBe("NG");
    expect(normalizeCountry("SA")).toBe("SA");
  });

  test("refuses anything that is not a real country", () => {
    expect(normalizeCountry("XX")).toBeNull();   // not a country
    expect(normalizeCountry("NGA")).toBeNull();  // three letters
    expect(normalizeCountry("N")).toBeNull();    // one letter
    expect(normalizeCountry("")).toBeNull();
    expect(normalizeCountry(null)).toBeNull();
    expect(normalizeCountry(undefined)).toBeNull();
    expect(normalizeCountry("9G")).toBeNull();   // digits
    expect(normalizeCountry("N-G")).toBeNull();  // punctuation
  });
});

describe("countryName / countryFlag", () => {
  test("names the known world", () => {
    expect(countryName("NG")).toBe("Nigeria");
    expect(countryName("SA")).toBe("Saudi Arabia");
    expect(countryName("gb")).toBe("United Kingdom");
  });

  test("says nothing for the unknown", () => {
    expect(countryName("XX")).toBeNull();
    expect(countryName(null)).toBeNull();
    expect(countryFlag("XX")).toBe("");
    expect(countryFlag(null)).toBe("");
  });

  test("the flag is the regional-indicator pair for the code", () => {
    // NG = U+1F1F3 U+1F1EC
    expect(countryFlag("NG")).toBe("\u{1F1F3}\u{1F1EC}");
    expect(countryFlag("SA")).toBe("\u{1F1F8}\u{1F1E6}");
  });
});

describe("aggregateCountries — the room's own geography", () => {
  test("counts only the hands that said, sorted by how many", () => {
    const tally = aggregateCountries([
      { cc: "NG" }, { cc: "ng" }, { cc: "NG" }, { cc: "GH" }, { cc: "EG" }, { cc: "EG" }, {},
    ]);
    expect(tally).toHaveLength(3);
    expect(tally[0]).toMatchObject({ code: "NG", n: 3 });
    expect(tally[1]).toMatchObject({ code: "EG", n: 2 });
    expect(tally[2]).toMatchObject({ code: "GH", n: 1 });
    /* the silent hand (no cc) is not guessed for — not even a row */
    expect(tally.find((t) => t.code === "??")).toBeUndefined();
  });

  test("refuses invented countries entirely", () => {
    const tally = aggregateCountries([{ cc: "ZZ" }, { cc: "A1" }, { cc: "toolong" }]);
    expect(tally).toHaveLength(0);
  });

  test("ties break alphabetically — stable, honest order", () => {
    const tally = aggregateCountries([{ cc: "US" }, { cc: "GB" }, { cc: "US" }, { cc: "GB" }]);
    expect(tally.map((t) => t.code)).toEqual(["GB", "US"]);
  });

  test("the flag rides with every tally the panels render", () => {
    const [first] = aggregateCountries([{ cc: "NG" }]);
    expect(first.flag).toBe("\u{1F1F3}\u{1F1EC}");
    expect(first.name).toBe("Nigeria");
  });
});

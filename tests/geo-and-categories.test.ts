import { describe, expect, it } from "vitest";
import {
  ALL_DISTRICTS,
  BANGLADESH_DIVISIONS,
  getDistrictsForDivision,
  isWithinBangladeshBounds
} from "@/data/bangladesh-geo";
import { BANGLADESH_DIVISIONS_GEOJSON } from "@/data/bangladesh-divisions";
import {
  BUDGET_PRESETS,
  MOOD_FILTERS,
  PLACE_CATEGORIES,
  getCategoryColor,
  getCategoryLabel
} from "@/data/place-categories";

describe("Bangladesh Geo Data & Bounds", () => {
  it("contains all 8 divisions and 64 districts within Bangladesh bounds", () => {
    expect(BANGLADESH_DIVISIONS).toHaveLength(8);
    expect(ALL_DISTRICTS).toHaveLength(64);

    for (const district of ALL_DISTRICTS) {
      expect(isWithinBangladeshBounds(district.lat, district.lng)).toBe(true);
      expect(district.upazilas.length).toBeGreaterThan(0);
    }

    expect(getDistrictsForDivision("Sylhet")).toHaveLength(4);
    expect(getDistrictsForDivision("NonExistent")).toEqual([]);
  });

  it("rejects non-finite and out-of-country coordinates", () => {
    expect(isWithinBangladeshBounds(Number.NaN, 90.4)).toBe(false);
    expect(isWithinBangladeshBounds(23.8, Number.POSITIVE_INFINITY)).toBe(false);
    expect(isWithinBangladeshBounds(28.6139, 77.209)).toBe(false);
  });

  it("defines closed GeoJSON polygons for every division", () => {
    expect(BANGLADESH_DIVISIONS_GEOJSON.features).toHaveLength(8);
    for (const feature of BANGLADESH_DIVISIONS_GEOJSON.features) {
      const ring = feature.geometry.coordinates[0];
      expect(ring.length).toBeGreaterThanOrEqual(4);
      expect(ring[0]).toEqual(ring[ring.length - 1]);
    }
  });
});

describe("Place Categories & Filters", () => {
  it("provides bilingual labels, hex colors, and subcategories for all categories", () => {
    expect(PLACE_CATEGORIES).toHaveLength(8);
    for (const cat of PLACE_CATEGORIES) {
      expect(getCategoryLabel(cat.key, "en")).toBe(cat.label);
      expect(getCategoryLabel(cat.key, "bn")).toBe(cat.labelBn);
      expect(getCategoryColor(cat.key)).toMatch(/^#[0-9A-F]{6}$/i);
      expect(cat.subcategories.length).toBeGreaterThan(0);
    }
    expect(MOOD_FILTERS.length).toBeGreaterThanOrEqual(5);
    expect(BUDGET_PRESETS.map((b) => b.amount)).toEqual([100, 300, 500, 1000]);
  });
});

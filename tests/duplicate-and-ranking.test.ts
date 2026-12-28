import { describe, expect, it } from "vitest";
import {
  findPotentialDuplicatePlace,
  haversineDistanceMeters,
  nameSimilarityScore,
  normalizePlaceName
} from "@/lib/places/duplicate-check";
import { computeTrustRanking } from "@/lib/ranking/trust-rank";
import { deriveLabelFromCounts } from "@/lib/safety/aggregator";

describe("Duplicate Place Detection", () => {
  it("returns the closest duplicate match rather than the first array item", () => {
    const dup = findPotentialDuplicatePlace("Lalbagh Fort Cafe", 23.719, 90.388, [
      {
        id: "far",
        name: "Lalbagh Fort",
        slug: "lalbagh-fort-far",
        district: "Dhaka",
        latitude: 23.7194,
        longitude: 90.3884
      },
      {
        id: "near",
        name: "Lalbagh Fort Gate",
        slug: "lalbagh-fort-gate",
        district: "Dhaka",
        latitude: 23.71905,
        longitude: 90.38805
      }
    ]);

    expect(dup?.id).toBe("near");
    expect(dup?.distanceMeters).toBeLessThan(15);
  });

  it("handles non-finite coordinates and empty names gracefully", () => {
    expect(
      findPotentialDuplicatePlace("Test", Number.NaN, 90.4, [
        { id: "p1", name: "Test", slug: "test", district: "Dhaka", latitude: 23.8, longitude: 90.4 }
      ])
    ).toBeNull();
    expect(normalizePlaceName("   !!!   ")).toBe("");
    expect(nameSimilarityScore("", "Dhaka")).toBe(0);
    expect(haversineDistanceMeters(23.8103, 90.4125, 23.8103, 90.4125)).toBe(0);
  });
});

describe("Trust Ranking & Safety Label Derivation", () => {
  it("guards non-finite inputs and applies flagged penalty", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    const clean = computeTrustRanking(
      {
        authorTrustScore: 80,
        helpfulVotes: 5,
        visitConfirmed: true,
        reviewLengthChars: 280,
        hasDimensionalRatings: true,
        createdAt: now
      },
      now
    );
    const flagged = computeTrustRanking(
      {
        authorTrustScore: 80,
        helpfulVotes: 5,
        visitConfirmed: true,
        reviewLengthChars: 280,
        hasDimensionalRatings: true,
        createdAt: now,
        isFlagged: true
      },
      now
    );
    const nonFinite = computeTrustRanking(
      {
        authorTrustScore: Number.NaN,
        helpfulVotes: Number.NaN,
        visitConfirmed: false,
        reviewLengthChars: Number.NaN,
        hasDimensionalRatings: false,
        createdAt: now
      },
      now
    );

    expect(flagged.score).toBeCloseTo(clean.score * 0.4, 1);
    expect(Number.isFinite(nonFinite.score)).toBe(true);
    expect(nonFinite.factors.trust).toBe(0);
  });

  it("derives GREEN, YELLOW, RED, and GREY safety labels accurately", () => {
    expect(deriveLabelFromCounts(0, 0, 0, 0)).toBe("GREY");
    expect(deriveLabelFromCounts(5, 4, 1, 0)).toBe("GREEN");
    expect(deriveLabelFromCounts(4, 2, 2, 0)).toBe("YELLOW");
    expect(deriveLabelFromCounts(5, 2, 1, 2)).toBe("RED");
  });
});

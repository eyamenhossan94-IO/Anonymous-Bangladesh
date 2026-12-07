import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import { hasPermission } from "@/lib/auth/permissions";
import { toPublicProfile } from "@/lib/auth/session";
import {
  calculateMemberLevel,
  getLevelProgress,
  REPUTATION_POINTS
} from "@/lib/reputation/engine";
import { computeTrustRanking } from "@/lib/ranking/trust-rank";
import { aggregateSafetyReviews } from "@/lib/safety/aggregator";
import { findPotentialDuplicatePlace } from "@/lib/places/duplicate-check";
import { createPlaceSchema, createReviewSchema, registerSchema } from "@/lib/validation/schemas";
import { detectImageMime, stripJpegMetadata } from "@/lib/media/exif-strip";
import { nameSimilarityScore, normalizePlaceName } from "@/lib/places/duplicate-check";
import { sanitizeSlug, sanitizeText } from "@/lib/security/sanitize";

describe("Authentication & Password Security", () => {
  it("hashes and verifies passwords with Argon2id without exposing plaintext", () => {
    const hash = hashPassword("DhakaSecure2026!");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(verifyPassword("DhakaSecure2026!", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
  });
});

describe("Profile Privacy & RBAC Authorization", () => {
  it("strips any private account fields when projecting public profile", () => {
    const fakeProfile = {
      id: "prof_1",
      userId: "usr_secret",
      username: "HiddenExplorer_27",
      avatarId: "avatar-compass",
      bio: "Traveler",
      homeDivision: "Dhaka",
      homeDistrict: "Dhaka",
      interests: ["Food"],
      reputationPoints: 120,
      trustScore: 72,
      level: "ACTIVE_MEMBER" as const,
      isVerifiedMember: true,
      lastUsernameChangeAt: null,
      allowIncomingMessages: true,
      allowAnonymousInbox: true,
      showSavedPublicly: false,
      preferredLocale: "en",
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const publicDto = toPublicProfile(fakeProfile);
    expect((publicDto as unknown as Record<string, unknown>).userId).toBeUndefined();
    expect((publicDto as unknown as Record<string, unknown>).email).toBeUndefined();
    expect(publicDto.username).toBe("HiddenExplorer_27");
  });

  it("isolates sensitive reports from ordinary content moderators", () => {
    expect(hasPermission("CONTENT_MODERATOR", "CONTENT_MODERATE")).toBe(true);
    expect(hasPermission("CONTENT_MODERATOR", "SENSITIVE_REPORT_VIEW")).toBe(false);
    expect(hasPermission("PLACE_REVIEWER", "PLACE_APPROVE")).toBe(true);
    expect(hasPermission("PLACE_REVIEWER", "USER_BAN")).toBe(false);
    expect(hasPermission("SENSITIVE_REPORT_HANDLER", "SENSITIVE_REPORT_VIEW")).toBe(true);
    expect(hasPermission("MEMBER", "PLACE_APPROVE")).toBe(false);
  });
});

describe("Bangladesh Reputation System (BRS)", () => {
  it("maps points accurately across all 6 member levels", () => {
    expect(calculateMemberLevel(0)).toBe("NEW_EXPLORER");
    expect(calculateMemberLevel(99)).toBe("NEW_EXPLORER");
    expect(calculateMemberLevel(100)).toBe("ACTIVE_MEMBER");
    expect(calculateMemberLevel(300)).toBe("COMMUNITY_CONTRIBUTOR");
    expect(calculateMemberLevel(700)).toBe("TRUSTED_CONTRIBUTOR");
    expect(calculateMemberLevel(1500)).toBe("EXPERT_CONTRIBUTOR");
    expect(calculateMemberLevel(3000)).toBe("COMMUNITY_AMBASSADOR");
  });

  it("computes progress toward next tier and enforces expected activity points", () => {
    expect(REPUTATION_POINTS.ACCOUNT_VERIFICATION).toBe(20);
    expect(REPUTATION_POINTS.PLACE_APPROVED).toBe(30);
    expect(REPUTATION_POINTS.MEANINGFUL_REVIEW).toBe(10);
    expect(REPUTATION_POINTS.HELPFUL_VOTE_RECEIVED).toBe(3);

    const progress = getLevelProgress(200);
    expect(progress.current.level).toBe("ACTIVE_MEMBER");
    expect(progress.next?.level).toBe("COMMUNITY_CONTRIBUTOR");
    expect(progress.pointsToNext).toBe(100);
    expect(progress.progressPercent).toBe(50);
  });
});

describe("Community Trust Ranking Formula", () => {
  it("prioritizes confirmed-visit detailed helpful reviews while keeping new members eligible", () => {
    const now = new Date("2026-12-01T12:00:00Z");

    const trustedConfirmed = computeTrustRanking(
      {
        authorTrustScore: 85,
        helpfulVotes: 12,
        visitConfirmed: true,
        reviewLengthChars: 240,
        hasDimensionalRatings: true,
        createdAt: new Date("2026-11-28T12:00:00Z")
      },
      now
    );

    const newMemberReview = computeTrustRanking(
      {
        authorTrustScore: 50,
        helpfulVotes: 0,
        visitConfirmed: false,
        reviewLengthChars: 120,
        hasDimensionalRatings: false,
        createdAt: new Date("2026-11-30T12:00:00Z")
      },
      now
    );

    expect(trustedConfirmed.score).toBeGreaterThan(newMemberReview.score);
    expect(newMemberReview.score).toBeGreaterThan(20);
    expect(trustedConfirmed.explanation).toContain("confirmed visit");
  });
});

describe("Safe Bangladesh Time-of-Day Aggregation", () => {
  it("never invents nighttime safety ratings when nighttime sample size is 0", () => {
    const summary = aggregateSafetyReviews([
      {
        id: "sr1",
        placeId: "p1",
        authorId: "a1",
        timeOfDay: "MORNING",
        overallSentiment: "GREEN",
        securityPresence: 4,
        cctvArrangement: 4,
        lightingCondition: 5,
        crowdCondition: 4,
        cleanliness: 4,
        entranceExitClarity: 4,
        transportAvailability: 5,
        emergencySupport: 3,
        accessibilityScore: 4,
        familyFriendly: true,
        soloFriendly: true,
        wellLit: true,
        securityPersonnel: true,
        wheelchairAccessible: false,
        childFriendly: true,
        populatedArea: true,
        notes: "Very comfortable morning walk.",
        status: "APPROVED",
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]);

    expect(summary.overallLabel).toBe("GREEN");
    expect(summary.byTimeOfDay.MORNING.label).toBe("GREEN");
    expect(summary.byTimeOfDay.NIGHTTIME.label).toBe("GREY");
    expect(summary.byTimeOfDay.NIGHTTIME.reviewCount).toBe(0);
  });
});

describe("Text and Slug Sanitization", () => {
  it("removes control characters, escapes angle brackets, and creates safe slugs", () => {
    expect(sanitizeText("Hello\u0000 <script>alert(1)</script>")).toBe(
      "Hello &lt;script&gt;alert(1)&lt;/script&gt;"
    );
    expect(sanitizeSlug("  ঢাকা Tea & Coffee!  ")).toBe("tea-coffee");
  });
});

describe("Duplicate Place Detection & Validation", () => {
  it("normalizes punctuation and preserves Bengali letters for duplicate matching", () => {
    expect(normalizePlaceName("  ঢাকা—নগর!  ")).toBe("ঢাকা নগর");
    expect(nameSimilarityScore("ঢাকা নগর", "ঢাকা নগর চত্বর")).toBeGreaterThanOrEqual(0.5);
  });

  it("flags nearby duplicate place names within 250 meters", () => {
    const dup = findPotentialDuplicatePlace("Rabindra Sarobar Lake", 23.7462, 90.3766, [
      {
        id: "p1",
        name: "Rabindra Sarobar",
        slug: "rabindra-sarobar",
        district: "Dhaka",
        latitude: 23.7461,
        longitude: 90.3765
      }
    ]);
    expect(dup).not.toBeNull();
    expect(dup?.distanceMeters).toBeLessThan(60);
  });

  it("rejects coordinates outside Bangladesh and validates registration fields", () => {
    const badPlace = createPlaceSchema.safeParse({
      name: "Outside Place",
      mainCategory: "TOURISM_AND_TRAVEL",
      subCategory: "Beaches",
      division: "Dhaka",
      district: "Dhaka",
      address: "Somewhere far",
      latitude: 51.5074,
      longitude: -0.1278,
      description: "Testing bounds check outside Bangladesh."
    });
    expect(badPlace.success).toBe(false);

    const badReg = registerSchema.safeParse({
      email: "not-an-email",
      password: "weak",
      username: "ab",
      acceptGuidelines: true
    });
    expect(badReg.success).toBe(false);

    const badReview = createReviewSchema.safeParse({
      placeId: "place_1",
      overallRating: 6,
      body: "Too short"
    });
    expect(badReview.success).toBe(false);
  });

  it("detects JPEG magic bytes and strips APP1 EXIF metadata", () => {
    const jpegWithExif = Buffer.concat([
      Buffer.from([0xff, 0xd8]), // SOI
      Buffer.from([0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66]), // APP1 Exif
      Buffer.from([0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]) // SOS + EOI
    ]);
    // Pad to 12 bytes for mime detection
    const padded = Buffer.concat([jpegWithExif, Buffer.alloc(2)]);
    expect(detectImageMime(padded)).toBe("image/jpeg");
    const stripped = stripJpegMetadata(jpegWithExif);
    expect(stripped.includes(Buffer.from("Exif"))).toBe(false);
  });
});

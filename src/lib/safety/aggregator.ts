import type { SafetyLabel, SafetyReview, TimeOfDay } from "@prisma/client";

export interface TimeSlotSummary {
  timeOfDay: TimeOfDay;
  label: SafetyLabel;
  reviewCount: number;
  lastUpdated: Date | null;
  averages: {
    securityPresence: number | null;
    lightingCondition: number | null;
    crowdCondition: number | null;
    transportAvailability: number | null;
  };
}

export interface PlaceSafetySummary {
  overallLabel: SafetyLabel;
  confidence: "INSUFFICIENT" | "LOW" | "MODERATE" | "HIGH";
  totalReviews: number;
  positiveCount: number;
  mixedCount: number;
  concernCount: number;
  lastReviewedAt: Date | null;
  byTimeOfDay: Record<TimeOfDay, TimeSlotSummary>;
  reportedFeatures: {
    familyFriendly: number;
    soloFriendly: number;
    wellLit: number;
    securityPersonnel: number;
    wheelchairAccessible: number;
    childFriendly: number;
    populatedArea: number;
  };
}

const ALL_TIME_SLOTS: TimeOfDay[] = ["MORNING", "AFTERNOON", "EVENING", "NIGHTTIME"];

/**
 * Aggregates approved safety reviews into transparent community feedback labels.
 * Never invents nighttime or daytime labels when sample count is 0.
 */
export function aggregateSafetyReviews(reviews: SafetyReview[]): PlaceSafetySummary {
  const approved = reviews.filter((r) => r.status === "APPROVED");
  const totalReviews = approved.length;

  let positiveCount = 0;
  let mixedCount = 0;
  let concernCount = 0;

  for (const r of approved) {
    if (r.overallSentiment === "GREEN") positiveCount++;
    else if (r.overallSentiment === "YELLOW") mixedCount++;
    else if (r.overallSentiment === "RED") concernCount++;
  }

  const overallLabel = deriveLabelFromCounts(totalReviews, positiveCount, mixedCount, concernCount);

  const confidence: PlaceSafetySummary["confidence"] =
    totalReviews === 0
      ? "INSUFFICIENT"
      : totalReviews < 3
        ? "LOW"
        : totalReviews < 8
          ? "MODERATE"
          : "HIGH";

  const byTimeOfDay = {} as Record<TimeOfDay, TimeSlotSummary>;
  for (const slot of ALL_TIME_SLOTS) {
    const slotReviews = approved.filter((r) => r.timeOfDay === slot);
    const sPos = slotReviews.filter((r) => r.overallSentiment === "GREEN").length;
    const sMix = slotReviews.filter((r) => r.overallSentiment === "YELLOW").length;
    const sCon = slotReviews.filter((r) => r.overallSentiment === "RED").length;

    byTimeOfDay[slot] = {
      timeOfDay: slot,
      label: deriveLabelFromCounts(slotReviews.length, sPos, sMix, sCon),
      reviewCount: slotReviews.length,
      lastUpdated: slotReviews.length
        ? new Date(Math.max(...slotReviews.map((r) => r.createdAt.getTime())))
        : null,
      averages: {
        securityPresence: avgField(slotReviews.map((r) => r.securityPresence)),
        lightingCondition: avgField(slotReviews.map((r) => r.lightingCondition)),
        crowdCondition: avgField(slotReviews.map((r) => r.crowdCondition)),
        transportAvailability: avgField(slotReviews.map((r) => r.transportAvailability))
      }
    };
  }

  const lastReviewedAt =
    approved.length > 0
      ? new Date(Math.max(...approved.map((r) => r.createdAt.getTime())))
      : null;

  return {
    overallLabel,
    confidence,
    totalReviews,
    positiveCount,
    mixedCount,
    concernCount,
    lastReviewedAt,
    byTimeOfDay,
    reportedFeatures: {
      familyFriendly: approved.filter((r) => r.familyFriendly).length,
      soloFriendly: approved.filter((r) => r.soloFriendly).length,
      wellLit: approved.filter((r) => r.wellLit).length,
      securityPersonnel: approved.filter((r) => r.securityPersonnel).length,
      wheelchairAccessible: approved.filter((r) => r.wheelchairAccessible).length,
      childFriendly: approved.filter((r) => r.childFriendly).length,
      populatedArea: approved.filter((r) => r.populatedArea).length
    }
  };
}

export function deriveLabelFromCounts(
  total: number,
  positive: number,
  mixed: number,
  concern: number
): SafetyLabel {
  if (total === 0) return "GREY";
  const concernRatio = concern / total;
  const positiveRatio = positive / total;

  if (concernRatio >= 0.4) return "RED";
  if (positiveRatio >= 0.65 && concern === 0) return "GREEN";
  if (positiveRatio >= 0.7 && concernRatio <= 0.15) return "GREEN";
  if (mixed > 0 || concern > 0) return "YELLOW";
  return "GREEN";
}

function avgField(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Number((sum / values.length).toFixed(1));
}

export const SAFETY_LABEL_META: Record<
  SafetyLabel,
  { title: string; titleBn: string; description: string; badgeClass: string }
> = {
  GREEN: {
    title: "Positive Community Feedback",
    titleBn: "ইতিবাচক কমিউনিটি মতামত",
    description: "Recent visitor reports mostly highlight comfortable, well-managed conditions.",
    badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
  },
  YELLOW: {
    title: "Mixed Experiences",
    titleBn: "মিশ্র অভিজ্ঞতা",
    description: "Visitors reported varying conditions depending on crowd levels or time of day.",
    badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/30"
  },
  RED: {
    title: "Reported Concerns",
    titleBn: "উদ্বেগজনক তথ্য রয়েছে",
    description: "Multiple contributors flagged safety or access concerns here. Review notes before visiting.",
    badgeClass: "bg-rose-500/15 text-rose-400 border-rose-500/30"
  },
  GREY: {
    title: "Insufficient Information",
    titleBn: "পর্যাপ্ত তথ্য নেই",
    description: "Not enough community safety reviews have been submitted for this place yet.",
    badgeClass: "bg-slate-500/15 text-slate-400 border-slate-500/30"
  }
};

import { MemberLevel, ReputationEventType, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const REPUTATION_POINTS: Record<ReputationEventType, number> = {
  ACCOUNT_VERIFICATION: 20,
  PLACE_APPROVED: 30,
  MEANINGFUL_REVIEW: 10,
  HELPFUL_VOTE_RECEIVED: 3,
  VERIFIED_PLACE_INFO: 15,
  SAFETY_REVIEW_APPROVED: 15,
  PLACE_UPDATE_APPROVED: 10,
  HELPFUL_ANSWER: 5,
  VISIT_CONFIRMED: 10,
  FRAUD_REVERSAL: -25,
  MODERATION_PENALTY: -15
};

export interface LevelThreshold {
  level: MemberLevel;
  label: string;
  labelBn: string;
  minPoints: number;
  maxPoints: number | null;
}

export const MEMBER_LEVELS: LevelThreshold[] = [
  { level: "NEW_EXPLORER", label: "New Explorer", labelBn: "নতুন অভিযাত্রী", minPoints: 0, maxPoints: 99 },
  { level: "ACTIVE_MEMBER", label: "Active Member", labelBn: "সক্রিয় সদস্য", minPoints: 100, maxPoints: 299 },
  { level: "COMMUNITY_CONTRIBUTOR", label: "Community Contributor", labelBn: "কমিউনিটি অবদানকারী", minPoints: 300, maxPoints: 699 },
  { level: "TRUSTED_CONTRIBUTOR", label: "Trusted Contributor", labelBn: "বিশ্বস্ত অবদানকারী", minPoints: 700, maxPoints: 1499 },
  { level: "EXPERT_CONTRIBUTOR", label: "Expert Contributor", labelBn: "বিশেষজ্ঞ অবদানকারী", minPoints: 1500, maxPoints: 2999 },
  { level: "COMMUNITY_AMBASSADOR", label: "Community Ambassador", labelBn: "কমিউনিটি অ্যাম্বাসেডর", minPoints: 3000, maxPoints: null }
];

export function calculateMemberLevel(points: number): MemberLevel {
  const safePoints = Math.max(0, points);
  for (let i = MEMBER_LEVELS.length - 1; i >= 0; i--) {
    if (safePoints >= MEMBER_LEVELS[i].minPoints) {
      return MEMBER_LEVELS[i].level;
    }
  }
  return "NEW_EXPLORER";
}

export function getLevelProgress(points: number) {
  const safePoints = Math.max(0, points);
  const currentIndex = MEMBER_LEVELS.findIndex(
    (lvl) => safePoints >= lvl.minPoints && (lvl.maxPoints === null || safePoints <= lvl.maxPoints)
  );
  const idx = currentIndex >= 0 ? currentIndex : 0;
  const current = MEMBER_LEVELS[idx];
  const next = MEMBER_LEVELS[idx + 1] ?? null;

  if (!next) {
    return {
      current,
      next: null,
      progressPercent: 100,
      pointsToNext: 0
    };
  }

  const span = next.minPoints - current.minPoints;
  const earnedInTier = safePoints - current.minPoints;
  const progressPercent = Math.min(100, Math.max(0, Math.round((earnedInTier / span) * 100)));

  return {
    current,
    next,
    progressPercent,
    pointsToNext: Math.max(0, next.minPoints - safePoints)
  };
}

export const DEFAULT_BADGE_DEFINITIONS = [
  {
    slug: "first-review",
    name: "First Review",
    nameBn: "প্রথম রিভিউ",
    description: "Shared a genuine place review with the community.",
    iconName: "MessageSquareHeart",
    criteriaKey: "reviews",
    threshold: 1
  },
  {
    slug: "trusted-reviewer",
    name: "Trusted Reviewer",
    nameBn: "বিশ্বস্ত রিভিউয়ার",
    description: "Published at least 5 reviews and maintained strong community trust.",
    iconName: "ShieldCheck",
    criteriaKey: "reviews",
    threshold: 5
  },
  {
    slug: "local-explorer",
    name: "Local Explorer",
    nameBn: "স্থানীয় অভিযাত্রী",
    description: "Confirmed visits across 3 or more locations.",
    iconName: "Compass",
    criteriaKey: "visits",
    threshold: 3
  },
  {
    slug: "hidden-gem-hunter",
    name: "Hidden Gem Hunter",
    nameBn: "অজানা স্থান সন্ধানী",
    description: "Submitted a new community-approved place.",
    iconName: "Gem",
    criteriaKey: "places_approved",
    threshold: 1
  },
  {
    slug: "helpful-member",
    name: "Helpful Member",
    nameBn: "সহায়ক সদস্য",
    description: "Received 10 or more helpful votes on reviews.",
    iconName: "ThumbsUp",
    criteriaKey: "helpful_votes",
    threshold: 10
  },
  {
    slug: "safety-contributor",
    name: "Safety Contributor",
    nameBn: "নিরাপত্তা অবদানকারী",
    description: "Contributed approved Safe Bangladesh field reports.",
    iconName: "ShieldAlert",
    criteriaKey: "safety_reviews",
    threshold: 2
  },
  {
    slug: "community-expert",
    name: "Community Expert",
    nameBn: "কমিউনিটি বিশেষজ্ঞ",
    description: "Reached 700+ Bangladesh Reputation System points.",
    iconName: "Award",
    criteriaKey: "reputation",
    threshold: 700
  },
  {
    slug: "bangladesh-explorer",
    name: "Bangladesh Explorer",
    nameBn: "বাংলাদেশ অভিযাত্রী",
    description: "Visited and logged places across at least 5 districts.",
    iconName: "MapPinned",
    criteriaKey: "districts",
    threshold: 5
  }
];

interface AwardParams {
  profileId: string;
  eventType: ReputationEventType;
  reason: string;
  sourceType?: string;
  sourceId?: string;
  trustDelta?: number;
  customPointsDelta?: number;
}

/**
 * Transactionally logs a reputation event, updates balance & level, adjusts trust score,
 * and unlocks any newly earned achievement badges.
 */
export async function awardReputationPoints(
  params: AwardParams,
  txClient?: Prisma.TransactionClient
) {
  const run = async (tx: Prisma.TransactionClient) => {
    const pointsDelta = params.customPointsDelta ?? REPUTATION_POINTS[params.eventType];
    const trustDelta = params.trustDelta ?? (pointsDelta > 0 ? 1.5 : -4.0);

    // Prevent duplicate awarding for the same source object (e.g. double vote or double verification)
    if (params.sourceType && params.sourceId) {
      const existing = await tx.reputationEvent.findFirst({
        where: {
          profileId: params.profileId,
          eventType: params.eventType,
          sourceType: params.sourceType,
          sourceId: params.sourceId,
          isReversed: false
        }
      });
      if (existing) {
        return null;
      }
    }

    const profile = await tx.anonymousProfile.findUniqueOrThrow({
      where: { id: params.profileId }
    });

    const nextPoints = Math.max(0, profile.reputationPoints + pointsDelta);
    const nextTrust = Math.min(100, Math.max(0, Number((profile.trustScore + trustDelta).toFixed(2))));
    const nextLevel = calculateMemberLevel(nextPoints);

    await tx.reputationEvent.create({
      data: {
        profileId: params.profileId,
        eventType: params.eventType,
        pointsDelta,
        trustDelta,
        sourceType: params.sourceType,
        sourceId: params.sourceId,
        reason: params.reason
      }
    });

    const updated = await tx.anonymousProfile.update({
      where: { id: params.profileId },
      data: {
        reputationPoints: nextPoints,
        trustScore: nextTrust,
        level: nextLevel
      }
    });

    await evaluateAndAwardBadges(params.profileId, updated.reputationPoints, tx);
    return updated;
  };

  if (txClient) return run(txClient);
  return prisma.$transaction(run);
}

/**
 * Checks real database contribution counts before awarding badges (never fabricated).
 */
export async function evaluateAndAwardBadges(
  profileId: string,
  reputationPoints: number,
  tx: Prisma.TransactionClient
) {
  const [reviewsCount, visitsCount, approvedPlacesCount, helpfulSum, safetyCount, districtsCount, definitions, earned] =
    await Promise.all([
      tx.placeReview.count({ where: { authorId: profileId, isApproved: true, deletedAt: null } }),
      tx.visitConfirmation.count({ where: { profileId } }),
      tx.place.count({ where: { submitterId: profileId, status: "APPROVED", deletedAt: null } }),
      tx.placeReview.aggregate({
        where: { authorId: profileId, deletedAt: null },
        _sum: { helpfulCount: true }
      }),
      tx.safetyReview.count({ where: { authorId: profileId, status: "APPROVED" } }),
      tx.visitedDistrict.count({ where: { profileId } }),
      tx.badgeDefinition.findMany(),
      tx.memberBadge.findMany({ where: { profileId }, select: { badgeId: true } })
    ]);

  const earnedSet = new Set(earned.map((e) => e.badgeId));
  const counts: Record<string, number> = {
    reviews: reviewsCount,
    visits: visitsCount,
    places_approved: approvedPlacesCount,
    helpful_votes: helpfulSum._sum.helpfulCount ?? 0,
    safety_reviews: safetyCount,
    reputation: reputationPoints,
    districts: districtsCount
  };

  for (const def of definitions) {
    if (earnedSet.has(def.id)) continue;
    const metric = counts[def.criteriaKey] ?? 0;
    if (metric >= def.threshold) {
      await tx.memberBadge.create({
        data: { profileId, badgeId: def.id }
      });
    }
  }
}

/**
 * Reverses a previously awarded reputation event (e.g. proven fraud or spam) with audit trail.
 */
export async function reverseReputationEvent(
  eventId: string,
  moderatorId: string,
  reason: string
) {
  return prisma.$transaction(async (tx) => {
    const event = await tx.reputationEvent.findUniqueOrThrow({ where: { id: eventId } });
    if (event.isReversed) return null;

    await tx.reputationEvent.update({
      where: { id: eventId },
      data: { isReversed: true }
    });

    const profile = await tx.anonymousProfile.findUniqueOrThrow({
      where: { id: event.profileId }
    });

    const nextPoints = Math.max(0, profile.reputationPoints - event.pointsDelta);
    const nextTrust = Math.max(0, Number((profile.trustScore - Math.max(5, event.trustDelta * 2)).toFixed(2)));

    await tx.reputationEvent.create({
      data: {
        profileId: event.profileId,
        eventType: "FRAUD_REVERSAL",
        pointsDelta: -event.pointsDelta,
        trustDelta: -5,
        sourceType: "reputation_event",
        sourceId: eventId,
        reason: `Reversed: ${reason}`
      }
    });

    await tx.moderationAction.create({
      data: {
        moderatorId,
        actionType: "REPUTATION_REVERSAL",
        targetType: "ANONYMOUS_PROFILE",
        targetId: event.profileId,
        reason
      }
    });

    return tx.anonymousProfile.update({
      where: { id: event.profileId },
      data: {
        reputationPoints: nextPoints,
        trustScore: nextTrust,
        level: calculateMemberLevel(nextPoints)
      }
    });
  });
}

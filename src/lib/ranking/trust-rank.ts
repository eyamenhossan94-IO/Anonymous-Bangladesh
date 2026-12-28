/**
 * Community Trust Ranking System
 *
 * Formula:
 *   R = (0.30 * T) + (0.25 * H) + (0.20 * V) + (0.15 * D) + (0.10 * F)
 *
 * All components are normalized to [0, 100].
 * R is strictly a discovery ranking score — never a replacement for the place's actual star rating.
 */

export interface TrustRankingInput {
  authorTrustScore: number; // 0..100
  helpfulVotes: number;
  visitConfirmed: boolean;
  reviewLengthChars: number;
  hasDimensionalRatings: boolean;
  createdAt: Date;
  isFlagged?: boolean;
}

export interface TrustRankingResult {
  score: number;
  explanation: string;
  factors: {
    trust: number;
    helpfulness: number;
    visit: number;
    detail: number;
    freshness: number;
  };
}

export function computeTrustRanking(
  input: TrustRankingInput,
  now: Date = new Date()
): TrustRankingResult {
  const T = clamp0to100(input.authorTrustScore);

  // Helpfulness scales smoothly with diminishing returns around 25 helpful votes
  const helpfulVotes = Number.isFinite(input.helpfulVotes) ? Math.max(0, input.helpfulVotes) : 0;
  const H = clamp0to100((Math.log1p(helpfulVotes) / Math.log1p(25)) * 100);

  // Visit confirmation grants full 100 on V; unconfirmed remains eligible (25 baseline)
  const V = input.visitConfirmed ? 100 : 25;

  // Detail quality reflects thoughtful length + structured ratings
  const reviewChars = Number.isFinite(input.reviewLengthChars)
    ? Math.max(0, input.reviewLengthChars)
    : 0;
  const lengthNorm = Math.min(1, reviewChars / 280) * 75;
  const dimensionBonus = input.hasDimensionalRatings ? 25 : 0;
  const D = clamp0to100(lengthNorm + dimensionBonus);

  // Freshness decays gradually over 365 days without hiding timeless helpful reviews
  const ageDays = Math.max(0, (now.getTime() - input.createdAt.getTime()) / (1000 * 60 * 60 * 24));
  const F = clamp0to100(100 * Math.exp(-ageDays / 180));

  let rawScore = 0.3 * T + 0.25 * H + 0.2 * V + 0.15 * D + 0.1 * F;

  if (input.isFlagged) {
    rawScore *= 0.4;
  }

  const score = Number(rawScore.toFixed(2));
  const explanation = buildTransparentExplanation({
    visitConfirmed: input.visitConfirmed,
    helpfulVotes,
    detailScore: D,
    freshnessScore: F
  });

  return {
    score,
    explanation,
    factors: {
      trust: Number(T.toFixed(1)),
      helpfulness: Number(H.toFixed(1)),
      visit: V,
      detail: Number(D.toFixed(1)),
      freshness: Number(F.toFixed(1))
    }
  };
}

function clamp0to100(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.min(100, Math.max(0, val));
}

function buildTransparentExplanation(params: {
  visitConfirmed: boolean;
  helpfulVotes: number;
  detailScore: number;
  freshnessScore: number;
}): string {
  const reasons: string[] = [];

  if (params.visitConfirmed) {
    reasons.push("includes a confirmed visit");
  }
  if (params.helpfulVotes > 0) {
    reasons.push(
      `received ${params.helpfulVotes} helpful ${params.helpfulVotes === 1 ? "vote" : "votes"}`
    );
  }
  if (params.detailScore >= 75) {
    reasons.push("provides detailed context and category ratings");
  }
  if (params.freshnessScore >= 80 && reasons.length < 2) {
    reasons.push("was shared recently");
  }

  if (reasons.length === 0) {
    return "Eligible community review ordered by trust and recency.";
  }

  return `Recommended because this review ${reasons.join(" and ")}.`;
}

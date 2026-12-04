import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { computeTrustRanking } from "@/lib/ranking/trust-rank";
import { awardReputationPoints } from "@/lib/reputation/engine";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to vote on reviews." }, { status: 401 });
  }

  // Anti-manipulation: limit helpful voting velocity
  const limit = checkRateLimit(`vote:${auth.profile.id}`, 30, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Helpful vote limit reached for now." }, { status: 429 });
  }

  const { reviewId } = (await req.json().catch(() => ({}))) as { reviewId?: string };
  if (!reviewId) {
    return NextResponse.json({ error: "Missing reviewId." }, { status: 400 });
  }

  const review = await prisma.placeReview.findUnique({
    where: { id: reviewId },
    include: { author: true }
  });
  if (!review || review.deletedAt) {
    return NextResponse.json({ error: "Review not found." }, { status: 404 });
  }

  // Self-voting prevention
  if (review.authorId === auth.profile.id) {
    return NextResponse.json({ error: "You cannot mark your own review as helpful." }, { status: 400 });
  }

  const existingVote = await prisma.placeReviewVote.findUnique({
    where: { reviewId_voterId: { reviewId, voterId: auth.profile.id } }
  });
  if (existingVote) {
    return NextResponse.json({ error: "You already voted on this review." }, { status: 409 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.placeReviewVote.create({
      data: { reviewId, voterId: auth.profile.id, isHelpful: true }
    });

    const nextHelpfulCount = review.helpfulCount + 1;
    const hasDimensional = Boolean(
      review.foodQualityRating ||
        review.serviceRating ||
        review.environmentRating ||
        review.cleanlinessRating ||
        review.valueRating
    );

    const ranking = computeTrustRanking({
      authorTrustScore: review.author.trustScore,
      helpfulVotes: nextHelpfulCount,
      visitConfirmed: review.visitConfirmed,
      reviewLengthChars: review.body.length,
      hasDimensionalRatings: hasDimensional,
      createdAt: review.createdAt,
      isFlagged: review.isFlagged
    });

    const savedReview = await tx.placeReview.update({
      where: { id: reviewId },
      data: {
        helpfulCount: nextHelpfulCount,
        rankingScore: ranking.score,
        rankingReason: ranking.explanation
      }
    });

    await awardReputationPoints(
      {
        profileId: review.authorId,
        eventType: "HELPFUL_VOTE_RECEIVED",
        sourceType: "place_review_vote",
        sourceId: `${reviewId}:${auth.profile.id}`,
        reason: "Received a helpful vote on a place review"
      },
      tx
    );

    return savedReview;
  });

  return NextResponse.json({ review: updated });
}

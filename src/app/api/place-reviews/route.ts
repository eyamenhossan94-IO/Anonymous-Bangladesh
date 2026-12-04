import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { createReviewSchema } from "@/lib/validation/schemas";
import { sanitizeText, getClientIpFromHeaders } from "@/lib/security/sanitize";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { computeTrustRanking } from "@/lib/ranking/trust-rank";
import { awardReputationPoints } from "@/lib/reputation/engine";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to submit a review." }, { status: 401 });
  }

  const ip = getClientIpFromHeaders(req.headers);
  const limit = checkRateLimit(`review:${auth.profile.id}:${ip}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many reviews submitted recently." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review payload." },
        { status: 400 }
      );
    }

    const place = await prisma.place.findUnique({
      where: { id: parsed.data.placeId },
      select: { id: true, name: true, slug: true, division: true, district: true, status: true }
    });
    if (!place || place.status !== "APPROVED") {
      return NextResponse.json({ error: "Place not found or not yet approved." }, { status: 404 });
    }

    const existing = await prisma.placeReview.findUnique({
      where: { placeId_authorId: { placeId: place.id, authorId: auth.profile.id } }
    });
    if (existing) {
      return NextResponse.json(
        { error: "You have already reviewed this place. Duplicate reviews are not permitted." },
        { status: 409 }
      );
    }

    const existingVisit = await prisma.visitConfirmation.findUnique({
      where: { placeId_profileId: { placeId: place.id, profileId: auth.profile.id } }
    });

    const visitConfirmed = Boolean(existingVisit) || parsed.data.confirmVisit;
    const cleanBody = sanitizeText(parsed.data.body, 3000);
    const hasDimensional = Boolean(
      parsed.data.foodQualityRating ||
        parsed.data.serviceRating ||
        parsed.data.environmentRating ||
        parsed.data.cleanlinessRating ||
        parsed.data.valueRating
    );

    const ranking = computeTrustRanking({
      authorTrustScore: auth.profile.trustScore,
      helpfulVotes: 0,
      visitConfirmed,
      reviewLengthChars: cleanBody.length,
      hasDimensionalRatings: hasDimensional,
      createdAt: new Date()
    });

    const result = await prisma.$transaction(async (tx) => {
      if (parsed.data.confirmVisit && !existingVisit) {
        await tx.visitConfirmation.create({
          data: { placeId: place.id, profileId: auth.profile.id }
        });
        await tx.visitedDistrict.upsert({
          where: { profileId_district: { profileId: auth.profile.id, district: place.district } },
          create: { profileId: auth.profile.id, division: place.division, district: place.district },
          update: {}
        });
        await awardReputationPoints(
          {
            profileId: auth.profile.id,
            eventType: "VISIT_CONFIRMED",
            sourceType: "place",
            sourceId: place.id,
            reason: `Confirmed visit to ${place.name}`
          },
          tx
        );
      }

      const review = await tx.placeReview.create({
        data: {
          placeId: place.id,
          authorId: auth.profile.id,
          overallRating: parsed.data.overallRating,
          foodQualityRating: parsed.data.foodQualityRating ?? null,
          serviceRating: parsed.data.serviceRating ?? null,
          environmentRating: parsed.data.environmentRating ?? null,
          cleanlinessRating: parsed.data.cleanlinessRating ?? null,
          valueRating: parsed.data.valueRating ?? null,
          accessibilityRating: parsed.data.accessibilityRating ?? null,
          title: parsed.data.title ? sanitizeText(parsed.data.title, 120) : null,
          body: cleanBody,
          visitConfirmed,
          rankingScore: ranking.score,
          rankingReason: ranking.explanation
        }
      });

      await awardReputationPoints(
        {
          profileId: auth.profile.id,
          eventType: "MEANINGFUL_REVIEW",
          sourceType: "place_review",
          sourceId: review.id,
          reason: `Published a review for ${place.name}`
        },
        tx
      );

      const agg = await tx.placeReview.aggregate({
        where: { placeId: place.id, isApproved: true, deletedAt: null },
        _avg: { overallRating: true },
        _count: { id: true }
      });

      const visitCount = await tx.visitConfirmation.count({ where: { placeId: place.id } });

      await tx.place.update({
        where: { id: place.id },
        data: {
          averageRating: Number((agg._avg.overallRating ?? 0).toFixed(2)),
          reviewCount: agg._count.id,
          visitCount
        }
      });

      return review;
    });

    return NextResponse.json({ review: result }, { status: 201 });
  } catch (err) {
    console.error("Review creation error:", err);
    return NextResponse.json({ error: "Failed to publish review." }, { status: 500 });
  }
}

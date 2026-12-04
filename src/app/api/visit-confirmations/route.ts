import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { awardReputationPoints } from "@/lib/reputation/engine";
import { computeTrustRanking } from "@/lib/ranking/trust-rank";
import { sanitizeText } from "@/lib/security/sanitize";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { placeId, note } = (await req.json().catch(() => ({}))) as { placeId?: string; note?: string };
  if (!placeId) {
    return NextResponse.json({ error: "placeId is required." }, { status: 400 });
  }

  const place = await prisma.place.findUnique({ where: { id: placeId } });
  if (!place || place.status !== "APPROVED") {
    return NextResponse.json({ error: "Place not found." }, { status: 404 });
  }

  const existing = await prisma.visitConfirmation.findUnique({
    where: { placeId_profileId: { placeId, profileId: auth.profile.id } }
  });
  if (existing) {
    return NextResponse.json({ error: "Visit already confirmed for this place." }, { status: 409 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.visitConfirmation.create({
      data: {
        placeId,
        profileId: auth.profile.id,
        note: note ? sanitizeText(note, 250) : null
      }
    });

    await tx.visitedDistrict.upsert({
      where: { profileId_district: { profileId: auth.profile.id, district: place.district } },
      create: { profileId: auth.profile.id, division: place.division, district: place.district },
      update: {}
    });

    const totalVisits = await tx.visitConfirmation.count({ where: { placeId } });
    await tx.place.update({ where: { id: placeId }, data: { visitCount: totalVisits } });

    const existingReview = await tx.placeReview.findUnique({
      where: { placeId_authorId: { placeId, authorId: auth.profile.id } },
      include: { author: true }
    });

    if (existingReview) {
      const ranking = computeTrustRanking({
        authorTrustScore: existingReview.author.trustScore,
        helpfulVotes: existingReview.helpfulCount,
        visitConfirmed: true,
        reviewLengthChars: existingReview.body.length,
        hasDimensionalRatings: true,
        createdAt: existingReview.createdAt,
        isFlagged: existingReview.isFlagged
      });
      await tx.placeReview.update({
        where: { id: existingReview.id },
        data: {
          visitConfirmed: true,
          rankingScore: ranking.score,
          rankingReason: ranking.explanation
        }
      });
    }

    await awardReputationPoints(
      {
        profileId: auth.profile.id,
        eventType: "VISIT_CONFIRMED",
        sourceType: "place",
        sourceId: placeId,
        reason: `Confirmed visit to ${place.name}`
      },
      tx
    );
  });

  return NextResponse.json({ confirmed: true });
}

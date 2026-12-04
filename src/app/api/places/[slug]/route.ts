import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { aggregateSafetyReviews } from "@/lib/safety/aggregator";
import { getAuthContext } from "@/lib/auth/session";
import { Prisma } from "@prisma/client";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const sort = req.nextUrl.searchParams.get("sort") || "recommended";
  const auth = await getAuthContext();

  const place = await prisma.place.findUnique({
    where: { slug },
    include: {
      media: true,
      submitter: { select: { id: true, username: true, avatarId: true, level: true, trustScore: true } },
      updates: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 5 },
      safetyReviews: {
        where: { status: "APPROVED" },
        include: {
          author: { select: { username: true, avatarId: true, level: true } }
        },
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!place || place.deletedAt) {
    return NextResponse.json({ error: "Place not found." }, { status: 404 });
  }

  let reviewOrderBy: Prisma.PlaceReviewOrderByWithRelationInput[] = [
    { rankingScore: "desc" },
    { createdAt: "desc" }
  ];
  if (sort === "helpful") reviewOrderBy = [{ helpfulCount: "desc" }, { rankingScore: "desc" }];
  else if (sort === "newest") reviewOrderBy = [{ createdAt: "desc" }];
  else if (sort === "highest") reviewOrderBy = [{ overallRating: "desc" }, { rankingScore: "desc" }];
  else if (sort === "lowest") reviewOrderBy = [{ overallRating: "asc" }, { rankingScore: "desc" }];

  const reviews = await prisma.placeReview.findMany({
    where: { placeId: place.id, isApproved: true, deletedAt: null },
    orderBy: reviewOrderBy,
    include: {
      author: {
        select: { id: true, username: true, avatarId: true, level: true, trustScore: true, isVerifiedMember: true }
      }
    }
  });

  const safetySummary = aggregateSafetyReviews(place.safetyReviews);

  let viewerState = {
    isSaved: false,
    hasConfirmedVisit: false,
    votedReviewIds: [] as string[]
  };

  if (auth) {
    const [saved, visited, votes] = await Promise.all([
      prisma.savedPlace.findUnique({
        where: { profileId_placeId: { profileId: auth.profile.id, placeId: place.id } }
      }),
      prisma.visitConfirmation.findUnique({
        where: { placeId_profileId: { placeId: place.id, profileId: auth.profile.id } }
      }),
      prisma.placeReviewVote.findMany({
        where: { voterId: auth.profile.id, reviewId: { in: reviews.map((r) => r.id) } },
        select: { reviewId: true }
      })
    ]);

    viewerState = {
      isSaved: Boolean(saved),
      hasConfirmedVisit: Boolean(visited),
      votedReviewIds: votes.map((v) => v.reviewId)
    };
  }

  return NextResponse.json({
    place,
    reviews,
    safetySummary,
    viewerState
  });
}

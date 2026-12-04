import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toPublicProfile } from "@/lib/auth/session";
import { getLevelProgress } from "@/lib/reputation/engine";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const profile = await prisma.anonymousProfile.findUnique({
    where: { username }
  });

  if (!profile) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  const [badges, recentReviews, submittedPlaces, counts] = await Promise.all([
    prisma.memberBadge.findMany({
      where: { profileId: profile.id },
      include: { badge: true },
      orderBy: { awardedAt: "desc" }
    }),
    prisma.placeReview.findMany({
      where: { authorId: profile.id, isApproved: true, deletedAt: null },
      include: { place: { select: { name: true, slug: true, district: true } } },
      orderBy: { createdAt: "desc" },
      take: 6
    }),
    prisma.place.findMany({
      where: { submitterId: profile.id, status: "APPROVED", deletedAt: null },
      select: { id: true, name: true, slug: true, district: true, mainCategory: true, averageRating: true },
      orderBy: { createdAt: "desc" },
      take: 6
    }),
    Promise.all([
      prisma.placeReview.count({ where: { authorId: profile.id, isApproved: true, deletedAt: null } }),
      prisma.visitConfirmation.count({ where: { profileId: profile.id } }),
      prisma.safetyReview.count({ where: { authorId: profile.id, status: "APPROVED" } })
    ])
  ]);

  return NextResponse.json({
    profile: toPublicProfile(profile),
    levelProgress: getLevelProgress(profile.reputationPoints),
    badges: badges.map((b) => ({
      name: b.badge.name,
      nameBn: b.badge.nameBn,
      description: b.badge.description,
      iconName: b.badge.iconName,
      awardedAt: b.awardedAt
    })),
    stats: {
      reviews: counts[0],
      visits: counts[1],
      safetyReviews: counts[2]
    },
    recentReviews,
    submittedPlaces
  });
}

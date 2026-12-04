import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { createSafetyReviewSchema } from "@/lib/validation/schemas";
import { sanitizeText } from "@/lib/security/sanitize";
import { aggregateSafetyReviews } from "@/lib/safety/aggregator";
import { awardReputationPoints } from "@/lib/reputation/engine";
import { Prisma, SafetyLabel } from "@prisma/client";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const division = sp.get("division");
  const district = sp.get("district");
  const label = sp.get("label") as SafetyLabel | null;
  const feature = sp.get("feature");
  const timeOfDay = sp.get("timeOfDay");
  const sort = sp.get("sort") || "safety_first";

  const where: Prisma.PlaceWhereInput = {
    status: "APPROVED",
    deletedAt: null
  };

  if (division) where.division = division;
  if (district) where.district = district;
  if (label && Object.values(SafetyLabel).includes(label)) where.safetyLabel = label;

  if (feature || timeOfDay) {
    const safetyFilter: Prisma.SafetyReviewWhereInput = { status: "APPROVED" };
    if (timeOfDay === "MORNING" || timeOfDay === "AFTERNOON" || timeOfDay === "EVENING" || timeOfDay === "NIGHTTIME") {
      safetyFilter.timeOfDay = timeOfDay;
    }
    if (feature === "familyFriendly") safetyFilter.familyFriendly = true;
    else if (feature === "soloFriendly") safetyFilter.soloFriendly = true;
    else if (feature === "wellLit") safetyFilter.wellLit = true;
    else if (feature === "securityPersonnel") safetyFilter.securityPersonnel = true;
    else if (feature === "wheelchairAccessible") safetyFilter.wheelchairAccessible = true;
    else if (feature === "childFriendly") safetyFilter.childFriendly = true;
    else if (feature === "populatedArea") safetyFilter.populatedArea = true;

    where.safetyReviews = { some: safetyFilter };
  }

  let orderBy: Prisma.PlaceOrderByWithRelationInput[] = [
    { safetyLabel: "asc" },
    { safetyReviewCount: "desc" },
    { averageRating: "desc" }
  ];
  if (sort === "popular") orderBy = [{ reviewCount: "desc" }];
  else if (sort === "trending") orderBy = [{ visitCount: "desc" }, { safetyReviewCount: "desc" }];
  else if (sort === "all") orderBy = [{ createdAt: "desc" }];

  const [places, alerts] = await Promise.all([
    prisma.place.findMany({
      where,
      orderBy,
      take: 50,
      include: {
        media: { take: 1 },
        safetyReviews: { where: { status: "APPROVED" } }
      }
    }),
    prisma.safetyAlert.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      take: 10
    })
  ]);

  return NextResponse.json({
    places: places.map((p) => ({
      ...p,
      safetySummary: aggregateSafetyReviews(p.safetyReviews)
    })),
    alerts
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to submit safety feedback." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createSafetyReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid safety review." },
        { status: 400 }
      );
    }

    const place = await prisma.place.findUnique({ where: { id: parsed.data.placeId } });
    if (!place || place.status !== "APPROVED") {
      return NextResponse.json({ error: "Place not found." }, { status: 404 });
    }

    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.safetyReview.create({
        data: {
          placeId: place.id,
          authorId: auth.profile.id,
          timeOfDay: parsed.data.timeOfDay,
          overallSentiment: parsed.data.overallSentiment,
          securityPresence: parsed.data.securityPresence,
          cctvArrangement: parsed.data.cctvArrangement ?? null,
          lightingCondition: parsed.data.lightingCondition,
          crowdCondition: parsed.data.crowdCondition,
          cleanliness: parsed.data.cleanliness ?? null,
          entranceExitClarity: parsed.data.entranceExitClarity ?? null,
          transportAvailability: parsed.data.transportAvailability,
          emergencySupport: parsed.data.emergencySupport ?? null,
          accessibilityScore: parsed.data.accessibilityScore ?? null,
          familyFriendly: parsed.data.familyFriendly,
          soloFriendly: parsed.data.soloFriendly,
          wellLit: parsed.data.wellLit,
          securityPersonnel: parsed.data.securityPersonnel,
          wheelchairAccessible: parsed.data.wheelchairAccessible,
          childFriendly: parsed.data.childFriendly,
          populatedArea: parsed.data.populatedArea,
          notes: sanitizeText(parsed.data.notes, 1500),
          status: "APPROVED"
        }
      });

      const allReviews = await tx.safetyReview.findMany({
        where: { placeId: place.id, status: "APPROVED" }
      });
      const summary = aggregateSafetyReviews(allReviews);

      await tx.place.update({
        where: { id: place.id },
        data: {
          safetyLabel: summary.overallLabel,
          safetyReviewCount: summary.totalReviews
        }
      });

      await awardReputationPoints(
        {
          profileId: auth.profile.id,
          eventType: "SAFETY_REVIEW_APPROVED",
          sourceType: "safety_review",
          sourceId: created.id,
          reason: `Submitted Safe Bangladesh feedback for ${place.name}`
        },
        tx
      );

      return { created, summary };
    });

    return NextResponse.json(review, { status: 201 });
  } catch (err) {
    console.error("Safety review error:", err);
    return NextResponse.json({ error: "Failed to save safety review." }, { status: 500 });
  }
}

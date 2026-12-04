import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { createPlaceSchema } from "@/lib/validation/schemas";
import { sanitizeSlug, sanitizeText, isValidSafeUrl, getClientIpFromHeaders } from "@/lib/security/sanitize";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { findPotentialDuplicatePlace, haversineDistanceMeters } from "@/lib/places/duplicate-check";
import { PlaceMainCategory, Prisma, SafetyLabel } from "@prisma/client";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const division = sp.get("division");
  const district = sp.get("district");
  const category = sp.get("category") as PlaceMainCategory | null;
  const safety = sp.get("safety") as SafetyLabel | null;
  const mood = sp.get("mood");
  const maxBudget = sp.get("maxBudget") ? Number(sp.get("maxBudget")) : null;
  const hiddenGems = sp.get("hiddenGems") === "1";
  const q = sp.get("q")?.trim();
  const sort = sp.get("sort") || "recommended";
  const userLat = sp.get("lat") ? Number(sp.get("lat")) : null;
  const userLng = sp.get("lng") ? Number(sp.get("lng")) : null;
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit") || 48)));

  const where: Prisma.PlaceWhereInput = {
    status: "APPROVED",
    deletedAt: null
  };

  if (division) where.division = division;
  if (district) where.district = district;
  if (category && Object.values(PlaceMainCategory).includes(category)) where.mainCategory = category;
  if (safety && Object.values(SafetyLabel).includes(safety)) where.safetyLabel = safety;
  if (mood) where.moodTags = { has: mood };
  if (hiddenGems) where.isHiddenGem = true;
  if (maxBudget && !Number.isNaN(maxBudget)) {
    where.approxBudgetBdt = { lte: maxBudget };
  }
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { nameBn: { contains: q, mode: "insensitive" } },
      { district: { contains: q, mode: "insensitive" } },
      { neighborhood: { contains: q, mode: "insensitive" } },
      { subCategory: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } }
    ];
  }

  let orderBy: Prisma.PlaceOrderByWithRelationInput[] = [
    { averageRating: "desc" },
    { reviewCount: "desc" }
  ];

  if (sort === "newest") orderBy = [{ createdAt: "desc" }];
  else if (sort === "popular") orderBy = [{ reviewCount: "desc" }, { visitCount: "desc" }];
  else if (sort === "highest_rated") orderBy = [{ averageRating: "desc" }];
  else if (sort === "safety_first") orderBy = [{ safetyLabel: "asc" }, { safetyReviewCount: "desc" }, { averageRating: "desc" }];

  const places = await prisma.place.findMany({
    where,
    orderBy,
    take: limit,
    include: {
      media: { take: 2, orderBy: { createdAt: "asc" } },
      submitter: { select: { username: true, avatarId: true, level: true } }
    }
  });

  const enriched = places.map((p) => {
    const distanceKm =
      userLat !== null && userLng !== null && !Number.isNaN(userLat) && !Number.isNaN(userLng)
        ? Number((haversineDistanceMeters(userLat, userLng, p.latitude, p.longitude) / 1000).toFixed(2))
        : null;
    return { ...p, distanceKm };
  });

  if (sort === "nearby" && userLat !== null && userLng !== null) {
    enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }

  return NextResponse.json({ places: enriched, total: enriched.length });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Please sign in to submit a place." }, { status: 401 });
  }

  const ip = getClientIpFromHeaders(req.headers);
  const limit = checkRateLimit(`place_submit:${auth.profile.id}:${ip}`, 8, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Submission rate limit reached. Try again later." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = createPlaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid place submission.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    // Check nearby places in the same district to prevent duplicate listings
    const nearby = await prisma.place.findMany({
      where: {
        district: parsed.data.district,
        deletedAt: null,
        status: { in: ["APPROVED", "PENDING"] }
      },
      select: { id: true, name: true, slug: true, district: true, latitude: true, longitude: true }
    });

    const duplicate = findPotentialDuplicatePlace(
      parsed.data.name,
      parsed.data.latitude,
      parsed.data.longitude,
      nearby
    );

    if (duplicate) {
      return NextResponse.json(
        {
          error: `A similar place "${duplicate.name}" already exists ${duplicate.distanceMeters}m away.`,
          duplicate
        },
        { status: 409 }
      );
    }

    const baseSlug = sanitizeSlug(`${parsed.data.name}-${parsed.data.district}`);
    const uniqueSuffix = Date.now().toString(36).slice(-4);
    const slug = `${baseSlug}-${uniqueSuffix}`;

    const safePhotos = parsed.data.photoUrls.filter(isValidSafeUrl);

    const place = await prisma.place.create({
      data: {
        slug,
        name: sanitizeText(parsed.data.name, 120),
        nameBn: parsed.data.nameBn ? sanitizeText(parsed.data.nameBn, 120) : null,
        mainCategory: parsed.data.mainCategory,
        subCategory: sanitizeText(parsed.data.subCategory, 60),
        division: sanitizeText(parsed.data.division, 40),
        district: sanitizeText(parsed.data.district, 40),
        upazila: parsed.data.upazila ? sanitizeText(parsed.data.upazila, 60) : null,
        neighborhood: parsed.data.neighborhood ? sanitizeText(parsed.data.neighborhood, 80) : null,
        address: sanitizeText(parsed.data.address, 240),
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
        description: sanitizeText(parsed.data.description, 2500),
        priceRange: parsed.data.priceRange,
        approxBudgetBdt: parsed.data.approxBudgetBdt ?? null,
        openingHours: parsed.data.openingHours ? sanitizeText(parsed.data.openingHours, 120) : null,
        contactInfo: parsed.data.contactInfo ? sanitizeText(parsed.data.contactInfo, 120) : null,
        bestVisitingTime: parsed.data.bestVisitingTime ? sanitizeText(parsed.data.bestVisitingTime, 100) : null,
        helpfulTips: parsed.data.helpfulTips ? sanitizeText(parsed.data.helpfulTips, 600) : null,
        moodTags: parsed.data.moodTags.map((t) => sanitizeText(t, 30)),
        isHiddenGem: parsed.data.isHiddenGem,
        status: "PENDING",
        submitterId: auth.profile.id,
        media: {
          create: safePhotos.map((url) => ({
            url,
            mediaType: "IMAGE",
            exifStripped: true
          }))
        }
      }
    });

    await prisma.notification.create({
      data: {
        profileId: auth.profile.id,
        type: "PLACE_SUBMITTED",
        title: "Place submitted for verification",
        body: `"${place.name}" is queued for reviewer verification. Once approved, you'll receive +30 BRS points.`,
        linkUrl: `/discover`
      }
    });

    return NextResponse.json({ place, message: "Submitted for community review." }, { status: 201 });
  } catch (err) {
    console.error("Create place error:", err);
    return NextResponse.json({ error: "Could not submit place." }, { status: 500 });
  }
}

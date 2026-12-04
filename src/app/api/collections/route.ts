import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to view saved collections." }, { status: 401 });
  }

  const [savedPlaces, collections, visitedDistricts, itineraries] = await Promise.all([
    prisma.savedPlace.findMany({
      where: { profileId: auth.profile.id },
      orderBy: { createdAt: "desc" },
      include: {
        place: {
          select: {
            id: true,
            slug: true,
            name: true,
            district: true,
            division: true,
            mainCategory: true,
            averageRating: true,
            safetyLabel: true,
            approxBudgetBdt: true
          }
        }
      }
    }),
    prisma.collection.findMany({
      where: { profileId: auth.profile.id },
      include: {
        items: {
          include: {
            place: { select: { id: true, slug: true, name: true, district: true, safetyLabel: true } }
          }
        }
      },
      orderBy: { createdAt: "desc" }
    }),
    prisma.visitedDistrict.findMany({
      where: { profileId: auth.profile.id },
      orderBy: { visitedAt: "desc" }
    }),
    prisma.tripItinerary.findMany({
      where: { profileId: auth.profile.id },
      include: {
        stops: {
          orderBy: { stopOrder: "asc" },
          include: { place: { select: { id: true, name: true, slug: true, district: true, latitude: true, longitude: true } } }
        }
      },
      orderBy: { createdAt: "desc" }
    })
  ]);

  return NextResponse.json({ savedPlaces, collections, visitedDistricts, itineraries });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    action: "toggle_save_place" | "toggle_visited_district" | "create_collection" | "add_to_collection" | "create_itinerary";
    placeId?: string;
    division?: string;
    district?: string;
    title?: string;
    description?: string;
    collectionId?: string;
    budgetBdt?: number;
    placeIds?: string[];
  };

  if (body.action === "toggle_save_place" && body.placeId) {
    const existing = await prisma.savedPlace.findUnique({
      where: { profileId_placeId: { profileId: auth.profile.id, placeId: body.placeId } }
    });
    if (existing) {
      await prisma.savedPlace.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false });
    }
    await prisma.savedPlace.create({ data: { profileId: auth.profile.id, placeId: body.placeId } });
    return NextResponse.json({ saved: true });
  }

  if (body.action === "toggle_visited_district" && body.division && body.district) {
    const existing = await prisma.visitedDistrict.findUnique({
      where: { profileId_district: { profileId: auth.profile.id, district: body.district } }
    });
    if (existing) {
      await prisma.visitedDistrict.delete({ where: { id: existing.id } });
      return NextResponse.json({ visited: false });
    }
    await prisma.visitedDistrict.create({
      data: {
        profileId: auth.profile.id,
        division: sanitizeText(body.division, 40),
        district: sanitizeText(body.district, 40)
      }
    });
    return NextResponse.json({ visited: true });
  }

  if (body.action === "create_collection" && body.title) {
    const collection = await prisma.collection.create({
      data: {
        profileId: auth.profile.id,
        title: sanitizeText(body.title, 80),
        description: body.description ? sanitizeText(body.description, 300) : null
      }
    });
    return NextResponse.json({ collection }, { status: 201 });
  }

  if (body.action === "add_to_collection" && body.collectionId && body.placeId) {
    const col = await prisma.collection.findFirst({
      where: { id: body.collectionId, profileId: auth.profile.id }
    });
    if (!col) return NextResponse.json({ error: "Collection not found." }, { status: 404 });
    await prisma.collectionItem.upsert({
      where: { collectionId_placeId: { collectionId: col.id, placeId: body.placeId } },
      create: { collectionId: col.id, placeId: body.placeId },
      update: {}
    });
    return NextResponse.json({ added: true });
  }

  if (body.action === "create_itinerary" && body.title && Array.isArray(body.placeIds)) {
    const itinerary = await prisma.tripItinerary.create({
      data: {
        profileId: auth.profile.id,
        title: sanitizeText(body.title, 100),
        budgetBdt: body.budgetBdt ? Number(body.budgetBdt) : null,
        stops: {
          create: body.placeIds.slice(0, 12).map((pid, idx) => ({
            placeId: pid,
            stopOrder: idx + 1
          }))
        }
      },
      include: { stops: { include: { place: true } } }
    });
    return NextResponse.json({ itinerary }, { status: 201 });
  }

  return NextResponse.json({ error: "Invalid collection action." }, { status: 400 });
}

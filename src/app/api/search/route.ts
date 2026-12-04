import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ALL_DISTRICTS } from "@/data/bangladesh-geo";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return NextResponse.json({
      places: [],
      districts: [],
      reviews: [],
      posts: [],
      communities: [],
      topics: []
    });
  }

  const lowerQ = q.toLowerCase();
  const matchedDistricts = ALL_DISTRICTS.filter(
    (d) =>
      d.name.toLowerCase().includes(lowerQ) ||
      d.nameBn.includes(q) ||
      d.division.toLowerCase().includes(lowerQ)
  ).slice(0, 8);

  const [places, reviews, posts, communities] = await Promise.all([
    prisma.place.findMany({
      where: {
        status: "APPROVED",
        deletedAt: null,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { nameBn: { contains: q, mode: "insensitive" } },
          { district: { contains: q, mode: "insensitive" } },
          { subCategory: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } }
        ]
      },
      take: 10,
      select: {
        id: true,
        slug: true,
        name: true,
        district: true,
        division: true,
        mainCategory: true,
        subCategory: true,
        averageRating: true,
        safetyLabel: true
      }
    }),
    prisma.placeReview.findMany({
      where: {
        isApproved: true,
        deletedAt: null,
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { body: { contains: q, mode: "insensitive" } }
        ]
      },
      take: 6,
      include: {
        place: { select: { name: true, slug: true, district: true } },
        author: { select: { username: true } }
      }
    }),
    prisma.post.findMany({
      where: {
        isRemoved: false,
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { content: { contains: q, mode: "insensitive" } },
          { topic: { contains: q, mode: "insensitive" } }
        ]
      },
      take: 8,
      include: {
        author: { select: { username: true } },
        community: { select: { name: true, slug: true } }
      }
    }),
    prisma.community.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
          { category: { contains: q, mode: "insensitive" } }
        ]
      },
      take: 6
    })
  ]);

  const topicSet = new Set<string>();
  for (const post of posts) {
    if (post.topic && post.topic.toLowerCase().includes(lowerQ)) {
      topicSet.add(post.topic);
    }
  }

  return NextResponse.json({
    places,
    districts: matchedDistricts,
    reviews,
    posts: posts.map((p) => ({
      ...p,
      author: p.isOneTimeAnon ? { username: p.anonAlias || "MaskedVoice" } : p.author
    })),
    communities,
    topics: Array.from(topicSet)
  });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");
  if (slug) {
    const challenge = await prisma.districtChallenge.findUnique({
      where: { slug, isActive: true },
      include: { questions: { orderBy: { sortOrder: "asc" } } }
    });
    if (!challenge) return NextResponse.json({ error: "Challenge not found." }, { status: 404 });
    return NextResponse.json({
      challenge: {
        id: challenge.id,
        slug: challenge.slug,
        title: challenge.title,
        description: challenge.description,
        mode: challenge.mode,
        questions: challenge.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          divisionName: q.divisionName,
          sortOrder: q.sortOrder
        }))
      }
    });
  }

  const challenges = await prisma.districtChallenge.findMany({
    where: { isActive: true },
    include: { _count: { select: { attempts: true, questions: true } } },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ challenges });
}

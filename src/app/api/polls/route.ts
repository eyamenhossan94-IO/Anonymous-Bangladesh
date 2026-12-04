import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";

export async function GET() {
  const auth = await getAuthContext();
  const [polls, topPlaces, divisionActivity] = await Promise.all([
    prisma.poll.findMany({
      where: { isPulse: true },
      orderBy: { createdAt: "desc" },
      include: { options: true }
    }),
    prisma.place.findMany({
      where: { status: "APPROVED", deletedAt: null },
      orderBy: [{ reviewCount: "desc" }, { averageRating: "desc" }],
      take: 6,
      select: { id: true, name: true, slug: true, district: true, division: true, mainCategory: true, averageRating: true, reviewCount: true }
    }),
    prisma.place.groupBy({
      by: ["division"],
      where: { status: "APPROVED", deletedAt: null },
      _count: { id: true }
    })
  ]);

  let votedMap = new Map<string, string>();
  if (auth) {
    const votes = await prisma.pollVote.findMany({
      where: { profileId: auth.profile.id, pollId: { in: polls.map((p) => p.id) } }
    });
    votedMap = new Map(votes.map((v) => [v.pollId, v.optionId]));
  }

  return NextResponse.json({
    polls: polls.map((p) => ({
      ...p,
      totalVotes: p.options.reduce((sum, o) => sum + o.voteCount, 0),
      viewerVotedOptionId: votedMap.get(p.id) ?? null
    })),
    topPlaces,
    divisionActivity: divisionActivity.map((d) => ({ division: d.division, placeCount: d._count.id }))
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to vote in polls." }, { status: 401 });
  }

  const { pollId, optionId } = (await req.json().catch(() => ({}))) as {
    pollId?: string;
    optionId?: string;
  };
  if (!pollId || !optionId) {
    return NextResponse.json({ error: "pollId and optionId are required." }, { status: 400 });
  }

  const existing = await prisma.pollVote.findUnique({
    where: { pollId_profileId: { pollId, profileId: auth.profile.id } }
  });
  if (existing) {
    return NextResponse.json({ error: "You have already voted in this poll." }, { status: 409 });
  }

  await prisma.$transaction([
    prisma.pollVote.create({ data: { pollId, optionId, profileId: auth.profile.id } }),
    prisma.pollOption.update({ where: { id: optionId }, data: { voteCount: { increment: 1 } } })
  ]);

  return NextResponse.json({ voted: true });
}

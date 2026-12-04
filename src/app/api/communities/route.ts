import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";

export async function GET() {
  const auth = await getAuthContext();
  const communities = await prisma.community.findMany({
    orderBy: { memberCount: "desc" },
    include: {
      _count: { select: { posts: true } }
    }
  });

  let joinedIds = new Set<string>();
  if (auth) {
    const memberships = await prisma.communityMember.findMany({
      where: { profileId: auth.profile.id },
      select: { communityId: true }
    });
    joinedIds = new Set(memberships.map((m) => m.communityId));
  }

  return NextResponse.json({
    communities: communities.map((c) => ({
      ...c,
      joined: joinedIds.has(c.id)
    }))
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to join communities." }, { status: 401 });
  }

  const { communityId } = (await req.json().catch(() => ({}))) as { communityId?: string };
  if (!communityId) {
    return NextResponse.json({ error: "communityId is required." }, { status: 400 });
  }

  const existing = await prisma.communityMember.findUnique({
    where: { communityId_profileId: { communityId, profileId: auth.profile.id } }
  });

  if (existing) {
    await prisma.$transaction([
      prisma.communityMember.delete({ where: { id: existing.id } }),
      prisma.community.update({ where: { id: communityId }, data: { memberCount: { decrement: 1 } } })
    ]);
    return NextResponse.json({ joined: false });
  }

  await prisma.$transaction([
    prisma.communityMember.create({ data: { communityId, profileId: auth.profile.id } }),
    prisma.community.update({ where: { id: communityId }, data: { memberCount: { increment: 1 } } })
  ]);
  return NextResponse.json({ joined: true });
}

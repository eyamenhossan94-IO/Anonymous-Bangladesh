import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, revokeCurrentSession, toPublicProfile, verifySameOrigin } from "@/lib/auth/session";
import { updateProfileSchema } from "@/lib/validation/schemas";
import { sanitizeText } from "@/lib/security/sanitize";
import { getLevelProgress } from "@/lib/reputation/engine";

const USERNAME_COOLDOWN_DAYS = 14;

export async function GET(req: NextRequest) {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const exportRequested = req.nextUrl.searchParams.get("export") === "1";

  const [profile, badges, repEvents, stats, blocks] = await Promise.all([
    prisma.anonymousProfile.findUniqueOrThrow({ where: { id: auth.profile.id } }),
    prisma.memberBadge.findMany({
      where: { profileId: auth.profile.id },
      include: { badge: true },
      orderBy: { awardedAt: "desc" }
    }),
    prisma.reputationEvent.findMany({
      where: { profileId: auth.profile.id },
      orderBy: { createdAt: "desc" },
      take: 30
    }),
    Promise.all([
      prisma.placeReview.count({ where: { authorId: auth.profile.id, deletedAt: null } }),
      prisma.placeReview.aggregate({
        where: { authorId: auth.profile.id, deletedAt: null },
        _sum: { helpfulCount: true }
      }),
      prisma.place.count({ where: { submitterId: auth.profile.id, deletedAt: null } }),
      prisma.visitConfirmation.count({ where: { profileId: auth.profile.id } }),
      prisma.safetyReview.count({ where: { authorId: auth.profile.id } })
    ]),
    prisma.userBlock.findMany({
      where: { blockerId: auth.profile.id },
      include: { blocked: { select: { id: true, username: true, avatarId: true } } }
    })
  ]);

  const payload = {
    profile: toPublicProfile(profile),
    levelProgress: getLevelProgress(profile.reputationPoints),
    badges: badges.map((b) => ({
      id: b.badge.id,
      slug: b.badge.slug,
      name: b.badge.name,
      nameBn: b.badge.nameBn,
      description: b.badge.description,
      iconName: b.badge.iconName,
      awardedAt: b.awardedAt
    })),
    reputationHistory: repEvents,
    stats: {
      totalReviews: stats[0],
      helpfulVotes: stats[1]._sum.helpfulCount ?? 0,
      placesSubmitted: stats[2],
      confirmedVisits: stats[3],
      safetyContributions: stats[4]
    },
    blockedUsers: blocks.map((b) => b.blocked)
  };

  if (exportRequested) {
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="anonymous-bangladesh-${profile.username}.json"`
      }
    });
  }

  return NextResponse.json(payload);
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid profile update." }, { status: 400 });
  }

  const current = await prisma.anonymousProfile.findUniqueOrThrow({
    where: { id: auth.profile.id }
  });

  const data: Record<string, unknown> = {};

  if (parsed.data.username && parsed.data.username !== current.username) {
    if (current.lastUsernameChangeAt) {
      const daysSince = (Date.now() - current.lastUsernameChangeAt.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince < USERNAME_COOLDOWN_DAYS) {
        const remaining = Math.ceil(USERNAME_COOLDOWN_DAYS - daysSince);
        return NextResponse.json(
          { error: `Username changes have a ${USERNAME_COOLDOWN_DAYS}-day cooldown. Try again in ${remaining} day(s).` },
          { status: 429 }
        );
      }
    }

    const taken = await prisma.anonymousProfile.findUnique({
      where: { username: parsed.data.username },
      select: { id: true }
    });
    if (taken) {
      return NextResponse.json({ error: "That username is already in use." }, { status: 409 });
    }
    data.username = parsed.data.username;
    data.lastUsernameChangeAt = new Date();
  }

  if (parsed.data.avatarId !== undefined) data.avatarId = sanitizeText(parsed.data.avatarId, 40);
  if (parsed.data.bio !== undefined) data.bio = parsed.data.bio ? sanitizeText(parsed.data.bio, 400) : null;
  if (parsed.data.homeDivision !== undefined) {
    data.homeDivision = parsed.data.homeDivision ? sanitizeText(parsed.data.homeDivision, 40) : null;
  }
  if (parsed.data.homeDistrict !== undefined) {
    data.homeDistrict = parsed.data.homeDistrict ? sanitizeText(parsed.data.homeDistrict, 40) : null;
  }
  if (parsed.data.interests !== undefined) {
    data.interests = parsed.data.interests.map((i) => sanitizeText(i, 40));
  }
  if (parsed.data.allowIncomingMessages !== undefined) {
    data.allowIncomingMessages = parsed.data.allowIncomingMessages;
  }
  if (parsed.data.allowAnonymousInbox !== undefined) {
    data.allowAnonymousInbox = parsed.data.allowAnonymousInbox;
  }
  if (parsed.data.showSavedPublicly !== undefined) {
    data.showSavedPublicly = parsed.data.showSavedPublicly;
  }
  if (parsed.data.preferredLocale !== undefined) {
    data.preferredLocale = parsed.data.preferredLocale;
  }

  const updated = await prisma.anonymousProfile.update({
    where: { id: auth.profile.id },
    data
  });

  return NextResponse.json({ profile: toPublicProfile(updated) });
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: auth.userId },
    data: {
      status: "DELETION_REQUESTED",
      deletionRequestedAt: new Date()
    }
  });

  await prisma.auditLog.create({
    data: {
      actorId: auth.userId,
      actorRole: auth.role,
      action: "ACCOUNT_DELETION_REQUESTED",
      resource: `user:${auth.userId}`
    }
  });

  await revokeCurrentSession();
  return NextResponse.json({ deletionRequested: true });
}

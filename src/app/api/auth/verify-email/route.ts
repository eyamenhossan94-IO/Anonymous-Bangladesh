import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sha256Hex } from "@/lib/security/crypto";
import { awardReputationPoints } from "@/lib/reputation/engine";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Missing verification token." }, { status: 400 });
  }

  const tokenHash = sha256Hex(token);
  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash },
    include: { user: { include: { profile: true } } }
  });

  if (!record || record.usedAt || record.expiresAt <= new Date() || record.purpose !== "EMAIL_VERIFY") {
    return NextResponse.json({ error: "Verification link is invalid or expired." }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.verificationToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() }
    });

    await tx.user.update({
      where: { id: record.userId },
      data: {
        emailVerifiedAt: new Date(),
        status: "ACTIVE"
      }
    });

    if (record.user.profile) {
      await tx.anonymousProfile.update({
        where: { id: record.user.profile.id },
        data: { isVerifiedMember: true }
      });

      await awardReputationPoints(
        {
          profileId: record.user.profile.id,
          eventType: "ACCOUNT_VERIFICATION",
          sourceType: "user",
          sourceId: record.userId,
          reason: "Completed account email verification"
        },
        tx
      );
    }
  });

  return NextResponse.redirect(new URL("/profile?verified=1", req.url));
}

export async function POST(req: NextRequest) {
  const { token } = (await req.json().catch(() => ({}))) as { token?: string };
  if (!token) {
    return NextResponse.json({ error: "Missing verification token." }, { status: 400 });
  }

  const tokenHash = sha256Hex(token);
  const record = await prisma.verificationToken.findUnique({
    where: { tokenHash },
    include: { user: { include: { profile: true } } }
  });

  if (!record || record.usedAt || record.expiresAt <= new Date() || record.purpose !== "EMAIL_VERIFY") {
    return NextResponse.json({ error: "Verification token is invalid or expired." }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.verificationToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() }
    });
    await tx.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: new Date(), status: "ACTIVE" }
    });
    if (record.user.profile) {
      await tx.anonymousProfile.update({
        where: { id: record.user.profile.id },
        data: { isVerifiedMember: true }
      });
      await awardReputationPoints(
        {
          profileId: record.user.profile.id,
          eventType: "ACCOUNT_VERIFICATION",
          sourceType: "user",
          sourceId: record.userId,
          reason: "Completed account email verification"
        },
        tx
      );
    }
  });

  return NextResponse.json({ verified: true });
}

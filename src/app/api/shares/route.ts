import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const body = await req.json().catch(() => ({})) as {
    entityType?: string;
    entityId?: string;
    platform?: string;
  };
  if (!body.entityType || !body.entityId || !body.platform) {
    return NextResponse.json({ error: "entityType, entityId, and platform are required." }, { status: 400 });
  }

  const auth = await getAuthContext();
  const code = randomBytes(5).toString("hex");
  const referral = await prisma.challengeReferral.create({
    data: {
      code,
      entityType: body.entityType,
      entityId: body.entityId,
      profileId: auth?.profile.id
    }
  });
  await prisma.viralShareEvent.create({
    data: {
      profileId: auth?.profile.id,
      entityType: body.entityType,
      entityId: body.entityId,
      platform: body.platform,
      referralCode: referral.code
    }
  });
  return NextResponse.json({ referralCode: referral.code });
}

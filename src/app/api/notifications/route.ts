import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const notifications = await prisma.notification.findMany({
    where: { profileId: auth.profile.id },
    orderBy: { createdAt: "desc" },
    take: 40
  });

  return NextResponse.json({ notifications });
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { notificationId } = (await req.json().catch(() => ({}))) as { notificationId?: string };

  if (notificationId) {
    await prisma.notification.updateMany({
      where: { id: notificationId, profileId: auth.profile.id },
      data: { isRead: true }
    });
  } else {
    await prisma.notification.updateMany({
      where: { profileId: auth.profile.id, isRead: false },
      data: { isRead: true }
    });
  }

  return NextResponse.json({ ok: true });
}

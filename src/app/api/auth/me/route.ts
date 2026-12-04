import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { getPermissionsForRole } from "@/lib/auth/permissions";
import { getLevelProgress } from "@/lib/reputation/engine";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ authenticated: false, profile: null });
  }

  const unreadNotifications = await prisma.notification.count({
    where: { profileId: auth.profile.id, isRead: false }
  });

  return NextResponse.json({
    authenticated: true,
    role: auth.role,
    permissions: getPermissionsForRole(auth.role),
    emailVerified: auth.emailVerified,
    profile: auth.profile,
    levelProgress: getLevelProgress(auth.profile.reputationPoints),
    unreadNotifications
  });
}

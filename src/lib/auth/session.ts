import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateSecureToken, hashIpAddress, sha256Hex } from "@/lib/security/crypto";
import { getClientIpFromHeaders } from "@/lib/security/sanitize";
import type { AnonymousProfile, SystemRole, AccountStatus } from "@prisma/client";

export const SESSION_COOKIE_NAME = "ab_session";
const SESSION_TTL_DAYS = 14;

export interface AuthenticatedContext {
  userId: string;
  role: SystemRole;
  status: AccountStatus;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  profile: PublicProfileDTO;
}

export interface PublicProfileDTO {
  id: string;
  username: string;
  avatarId: string;
  bio: string | null;
  homeDivision: string | null;
  homeDistrict: string | null;
  interests: string[];
  reputationPoints: number;
  trustScore: number;
  level: string;
  isVerifiedMember: boolean;
  allowIncomingMessages: boolean;
  allowAnonymousInbox: boolean;
  showSavedPublicly: boolean;
  preferredLocale: string;
  createdAt: Date;
}

/**
 * Projects an AnonymousProfile to a strictly public object.
 * Private User fields (email, phone, passwordHash, googleId) are never included.
 */
export function toPublicProfile(profile: AnonymousProfile): PublicProfileDTO {
  return {
    id: profile.id,
    username: profile.username,
    avatarId: profile.avatarId,
    bio: profile.bio,
    homeDivision: profile.homeDivision,
    homeDistrict: profile.homeDistrict,
    interests: profile.interests,
    reputationPoints: profile.reputationPoints,
    trustScore: profile.trustScore,
    level: profile.level,
    isVerifiedMember: profile.isVerifiedMember,
    allowIncomingMessages: profile.allowIncomingMessages,
    allowAnonymousInbox: profile.allowAnonymousInbox,
    showSavedPublicly: profile.showSavedPublicly,
    preferredLocale: profile.preferredLocale,
    createdAt: profile.createdAt
  };
}

export async function createSession(userId: string, headers: Headers) {
  const rawToken = generateSecureToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const ipHash = hashIpAddress(getClientIpFromHeaders(headers));
  const userAgent = (headers.get("user-agent") || "unknown").slice(0, 200);

  await prisma.userSession.create({
    data: {
      userId,
      tokenHash,
      ipHash,
      userAgent,
      expiresAt
    }
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });

  return { expiresAt };
}

export async function revokeCurrentSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await prisma.userSession.updateMany({
      where: { tokenHash: sha256Hex(rawToken), revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getAuthContext(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const session = await prisma.userSession.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          profile: true
        }
      }
    }
  });

  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    return null;
  }

  if (!session.user.profile) return null;
  if (session.user.status === "BANNED" || session.user.status === "SUSPENDED") {
    return null;
  }

  return {
    userId: session.user.id,
    role: session.user.role,
    status: session.user.status,
    emailVerified: Boolean(session.user.emailVerifiedAt),
    twoFactorEnabled: session.user.twoFactorEnabled,
    profile: toPublicProfile(session.user.profile)
  };
}

/**
 * Verifies same-origin state-changing requests to mitigate CSRF attacks.
 */
export function verifySameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser clients / curl without Origin header
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  try {
    const reqOrigin = new URL(origin).origin;
    const expectedOrigin = new URL(appUrl).origin;
    const host = request.headers.get("host");
    return reqOrigin === expectedOrigin || (host ? new URL(origin).host === host : false);
  } catch {
    return false;
  }
}

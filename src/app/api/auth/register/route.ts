import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation/schemas";
import { hashPassword } from "@/lib/security/password";
import { generateSecureToken, hashIpAddress, sha256Hex } from "@/lib/security/crypto";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIpFromHeaders, sanitizeText } from "@/lib/security/sanitize";
import { createSession, toPublicProfile, verifySameOrigin } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIpFromHeaders(req.headers);
  const limit = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration fields.", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const username = parsed.data.username.trim();

    const [existingEmail, existingUsername] = await Promise.all([
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
      prisma.anonymousProfile.findUnique({ where: { username }, select: { id: true } })
    ]);

    if (existingEmail) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    if (existingUsername) {
      return NextResponse.json({ error: "That anonymous username is already taken." }, { status: 409 });
    }

    const passwordHash = hashPassword(parsed.data.password);
    const verifyTokenRaw = generateSecureToken(24);
    const verifyTokenHash = sha256Hex(verifyTokenRaw);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          status: "PENDING_VERIFICATION",
          acceptedTermsAt: new Date()
        }
      });

      const profile = await tx.anonymousProfile.create({
        data: {
          userId: user.id,
          username,
          avatarId: sanitizeText(parsed.data.avatarId, 40),
          homeDivision: parsed.data.homeDivision ? sanitizeText(parsed.data.homeDivision, 40) : null,
          homeDistrict: parsed.data.homeDistrict ? sanitizeText(parsed.data.homeDistrict, 40) : null,
          interests: parsed.data.interests.map((i) => sanitizeText(i, 40))
        }
      });

      await tx.verificationToken.create({
        data: {
          userId: user.id,
          purpose: "EMAIL_VERIFY",
          tokenHash: verifyTokenHash,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
      });

      await tx.userSecurityEvent.create({
        data: {
          userId: user.id,
          eventType: "ACCOUNT_REGISTERED",
          ipHash: hashIpAddress(ip)
        }
      });

      await tx.notification.create({
        data: {
          profileId: profile.id,
          type: "SYSTEM",
          title: "Welcome to Anonymous Bangladesh",
          body: "Verify your email to unlock your +20 BRS onboarding points and full contributor tools.",
          linkUrl: "/profile"
        }
      });

      return { user, profile };
    });

    await createSession(created.user.id, req.headers);

    const verifyUrl = `${process.env.APP_URL || "http://localhost:3000"}/api/auth/verify-email?token=${verifyTokenRaw}`;
    if (!process.env.SMTP_HOST) {
      console.info(`[DEV EMAIL VERIFY] ${email} -> ${verifyUrl}`);
    }

    return NextResponse.json(
      {
        profile: toPublicProfile(created.profile),
        emailVerified: false,
        devVerificationToken: process.env.SMTP_HOST ? undefined : verifyTokenRaw
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Registration error:", err);
    return NextResponse.json({ error: "Unable to create account right now." }, { status: 500 });
  }
}

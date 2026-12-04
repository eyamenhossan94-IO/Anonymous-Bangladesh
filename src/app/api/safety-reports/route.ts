import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { createSafetyReportSchema } from "@/lib/validation/schemas";
import { isValidSafeUrl, sanitizeText } from "@/lib/security/sanitize";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to submit a private safety report." }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createSafetyReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid safety report." },
      { status: 400 }
    );
  }

  const report = await prisma.safetyReport.create({
    data: {
      placeId: parsed.data.placeId || null,
      district: sanitizeText(parsed.data.district, 40),
      locationDesc: sanitizeText(parsed.data.locationDesc, 200),
      category: parsed.data.category,
      timeOfDay: parsed.data.timeOfDay ?? null,
      description: sanitizeText(parsed.data.description, 2000),
      evidenceUrl:
        parsed.data.evidenceUrl && isValidSafeUrl(parsed.data.evidenceUrl)
          ? parsed.data.evidenceUrl
          : null,
      reporterId: auth.profile.id,
      status: "PENDING"
    }
  });

  await prisma.notification.create({
    data: {
      profileId: auth.profile.id,
      type: "SAFETY_REPORT",
      title: "Private safety report received",
      body: "Authorized safety moderators will review your report before any public summary is issued.",
      linkUrl: "/safe-bangladesh"
    }
  });

  return NextResponse.json({ reportId: report.id, status: report.status }, { status: 201 });
}

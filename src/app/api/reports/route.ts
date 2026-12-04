import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { createSensitiveReportSchema } from "@/lib/validation/schemas";
import { generateReportReferenceCode } from "@/lib/security/crypto";
import { isValidSafeUrl, sanitizeText } from "@/lib/security/sanitize";
import { ReportTargetType } from "@prisma/client";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const mySensitiveReports = await prisma.sensitiveReport.findMany({
    where: { reporterId: auth.profile.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      referenceCode: true,
      category: true,
      subject: true,
      district: true,
      status: true,
      handlerNote: true,
      createdAt: true,
      updatedAt: true
    }
  });

  return NextResponse.json({ reports: mySensitiveReports });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth) {
    return NextResponse.json({ error: "Sign in to submit a report." }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  // Branch 1: Private Sensitive Report (Report & Expose)
  if (body.kind === "sensitive") {
    const parsed = createSensitiveReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid sensitive report." },
        { status: 400 }
      );
    }

    const referenceCode = generateReportReferenceCode();
    const created = await prisma.sensitiveReport.create({
      data: {
        referenceCode,
        reporterId: auth.profile.id,
        category: parsed.data.category,
        subject: sanitizeText(parsed.data.subject, 160),
        description: sanitizeText(parsed.data.description, 5000),
        district: parsed.data.district ? sanitizeText(parsed.data.district, 40) : null,
        evidenceUrls: parsed.data.evidenceUrls.filter(isValidSafeUrl),
        status: "SUBMITTED"
      }
    });

    return NextResponse.json(
      {
        referenceCode: created.referenceCode,
        status: created.status,
        message: "Report logged privately for authorized handler review."
      },
      { status: 201 }
    );
  }

  // Branch 2: Ordinary content / place / review report
  const targetType = body.targetType as ReportTargetType;
  const targetId = typeof body.targetId === "string" ? body.targetId : "";
  const reason = typeof body.reason === "string" ? sanitizeText(body.reason, 200) : "";
  const details = typeof body.details === "string" ? sanitizeText(body.details, 1000) : null;

  if (!Object.values(ReportTargetType).includes(targetType) || !targetId || reason.length < 3) {
    return NextResponse.json({ error: "Invalid report fields." }, { status: 400 });
  }

  const report = await prisma.report.create({
    data: {
      reporterId: auth.profile.id,
      targetType,
      targetId,
      reason,
      details
    }
  });

  return NextResponse.json({ reportId: report.id, status: report.status }, { status: 201 });
}

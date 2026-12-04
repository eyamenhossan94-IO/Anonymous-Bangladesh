import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";
import { hasPermission, isStaffRole } from "@/lib/auth/permissions";
import { awardReputationPoints } from "@/lib/reputation/engine";
import { sanitizeText } from "@/lib/security/sanitize";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth || !isStaffRole(auth.role)) {
    return NextResponse.json({ error: "Staff authorization required." }, { status: 403 });
  }

  const canReviewPlaces = hasPermission(auth.role, "PLACE_APPROVE");
  const canModerateContent = hasPermission(auth.role, "CONTENT_MODERATE");
  const canModerateSafety = hasPermission(auth.role, "SAFETY_MODERATE");
  const canViewSensitive = hasPermission(auth.role, "SENSITIVE_REPORT_VIEW");
  const canViewAudit = hasPermission(auth.role, "AUDIT_VIEW");

  const [
    memberCount,
    placeCount,
    reviewCount,
    postCount,
    pendingPlaces,
    openReports,
    pendingSafetyReports,
    sensitiveReports,
    recentActions,
    viralStats
  ] = await Promise.all([
    prisma.anonymousProfile.count(),
    prisma.place.count({ where: { status: "APPROVED", deletedAt: null } }),
    prisma.placeReview.count({ where: { deletedAt: null } }),
    prisma.post.count({ where: { isRemoved: false } }),
    canReviewPlaces
      ? prisma.place.findMany({
          where: { status: "PENDING", deletedAt: null },
          orderBy: { createdAt: "asc" },
          include: { submitter: { select: { username: true, level: true } } }
        })
      : Promise.resolve([]),
    canModerateContent
      ? prisma.report.findMany({
          where: { status: { in: ["OPEN", "UNDER_REVIEW"] } },
          orderBy: { createdAt: "asc" },
          include: { reporter: { select: { username: true } } }
        })
      : Promise.resolve([]),
    canModerateSafety
      ? prisma.safetyReport.findMany({
          where: { status: "PENDING" },
          orderBy: { createdAt: "asc" },
          include: {
            place: { select: { name: true, slug: true } },
            reporter: { select: { username: true } }
          }
        })
      : Promise.resolve([]),
    canViewSensitive
      ? prisma.sensitiveReport.findMany({
          orderBy: { createdAt: "desc" },
          take: 25,
          select: {
            id: true,
            referenceCode: true,
            category: true,
            subject: true,
            description: true,
            district: true,
            status: true,
            handlerNote: true,
            createdAt: true
          }
        })
      : Promise.resolve([]),
    canViewAudit || canModerateContent
      ? prisma.moderationAction.findMany({
          orderBy: { createdAt: "desc" },
          take: 20
        })
      : Promise.resolve([]),
    Promise.all([
      prisma.poll.count(),
      prisma.quiz.count(),
      prisma.quizAttempt.count(),
      prisma.districtChallenge.count(),
      prisma.districtChallengeAttempt.count(),
      prisma.viralShareEvent.count()
    ])
  ]);

  if (canViewSensitive && sensitiveReports.length > 0) {
    await prisma.reportAccessLog.createMany({
      data: sensitiveReports.map((r) => ({
        reportId: r.id,
        viewerId: auth.userId,
        action: "QUEUE_VIEW"
      }))
    });
  }

  return NextResponse.json({
    role: auth.role,
    stats: {
      memberCount,
      placeCount,
      reviewCount,
      postCount,
      pollCount: viralStats[0],
      quizCount: viralStats[1],
      quizAttemptCount: viralStats[2],
      challengeCount: viralStats[3],
      challengeAttemptCount: viralStats[4],
      shareEventCount: viralStats[5]
    },
    pendingPlaces,
    openReports,
    pendingSafetyReports,
    sensitiveReports,
    recentActions
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const auth = await getAuthContext();
  if (!auth || !isStaffRole(auth.role)) {
    return NextResponse.json({ error: "Staff authorization required." }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    kind: "place_submission" | "content_report" | "safety_report" | "sensitive_report" | "safety_alert";
    targetId?: string;
    decision?: string;
    reason?: string;
    division?: string;
    district?: string;
    title?: string;
    summary?: string;
    severity?: "GREEN" | "YELLOW" | "RED";
  };

  const reason = sanitizeText(body.reason || "Moderation decision", 500);

  if (body.kind === "place_submission" && body.targetId) {
    if (!hasPermission(auth.role, "PLACE_APPROVE")) {
      return NextResponse.json({ error: "Missing PLACE_APPROVE permission." }, { status: 403 });
    }
    const place = await prisma.place.findUnique({ where: { id: body.targetId } });
    if (!place) return NextResponse.json({ error: "Place not found." }, { status: 404 });

    if (body.decision === "APPROVE") {
      await prisma.$transaction(async (tx) => {
        await tx.place.update({
          where: { id: place.id },
          data: { status: "APPROVED", approvedAt: new Date() }
        });
        await awardReputationPoints(
          {
            profileId: place.submitterId,
            eventType: "PLACE_APPROVED",
            sourceType: "place",
            sourceId: place.id,
            reason: `Place "${place.name}" verified and published`
          },
          tx
        );
        await tx.notification.create({
          data: {
            profileId: place.submitterId,
            type: "PLACE_APPROVED",
            title: "Your submitted place is live",
            body: `"${place.name}" was verified! You earned +30 BRS reputation points.`,
            linkUrl: `/places/${place.slug}`
          }
        });
        await tx.moderationAction.create({
          data: {
            moderatorId: auth.userId,
            actionType: "PLACE_APPROVED",
            targetType: "PLACE",
            targetId: place.id,
            reason
          }
        });
      });
      return NextResponse.json({ status: "APPROVED" });
    }

    await prisma.$transaction(async (tx) => {
      await tx.place.update({
        where: { id: place.id },
        data: { status: "REJECTED", rejectionReason: reason }
      });
      await tx.notification.create({
        data: {
          profileId: place.submitterId,
          type: "MODERATION",
          title: "Place submission update",
          body: `"${place.name}" was not published: ${reason}`,
          linkUrl: `/discover`
        }
      });
      await tx.moderationAction.create({
        data: {
          moderatorId: auth.userId,
          actionType: "PLACE_REJECTED",
          targetType: "PLACE",
          targetId: place.id,
          reason
        }
      });
    });
    return NextResponse.json({ status: "REJECTED" });
  }

  if (body.kind === "content_report" && body.targetId) {
    if (!hasPermission(auth.role, "CONTENT_MODERATE")) {
      return NextResponse.json({ error: "Missing CONTENT_MODERATE permission." }, { status: 403 });
    }
    const report = await prisma.report.findUnique({ where: { id: body.targetId } });
    if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });

    await prisma.$transaction(async (tx) => {
      const nextStatus = body.decision === "DISMISS" ? "DISMISSED" : "ACTION_TAKEN";
      await tx.report.update({
        where: { id: report.id },
        data: { status: nextStatus, resolution: reason }
      });

      if (body.decision === "REMOVE") {
        if (report.targetType === "POST") {
          await tx.post.update({ where: { id: report.targetId }, data: { isRemoved: true } });
        } else if (report.targetType === "PLACE_REVIEW") {
          await tx.placeReview.update({
            where: { id: report.targetId },
            data: { isApproved: false, isFlagged: true }
          });
        } else if (report.targetType === "COMMENT") {
          await tx.postComment.update({ where: { id: report.targetId }, data: { isRemoved: true } });
        }
      }

      await tx.moderationAction.create({
        data: {
          moderatorId: auth.userId,
          actionType: `REPORT_${body.decision || "RESOLVED"}`,
          targetType: report.targetType,
          targetId: report.targetId,
          reason
        }
      });
    });

    return NextResponse.json({ ok: true });
  }

  if (body.kind === "safety_report" && body.targetId) {
    if (!hasPermission(auth.role, "SAFETY_MODERATE")) {
      return NextResponse.json({ error: "Missing SAFETY_MODERATE permission." }, { status: 403 });
    }
    const nextStatus = body.decision === "APPROVE" ? "APPROVED" : "REJECTED";
    await prisma.$transaction([
      prisma.safetyReport.update({
        where: { id: body.targetId },
        data: { status: nextStatus, publicNote: reason, reviewedAt: new Date() }
      }),
      prisma.moderationAction.create({
        data: {
          moderatorId: auth.userId,
          actionType: `SAFETY_REPORT_${nextStatus}`,
          targetType: "SAFETY_REPORT",
          targetId: body.targetId,
          reason
        }
      })
    ]);
    return NextResponse.json({ status: nextStatus });
  }

  if (body.kind === "sensitive_report" && body.targetId) {
    if (!hasPermission(auth.role, "SENSITIVE_REPORT_UPDATE")) {
      return NextResponse.json({ error: "Missing SENSITIVE_REPORT_UPDATE permission." }, { status: 403 });
    }
    const validStatuses = ["ASSIGNED", "UNDER_INVESTIGATION", "INFO_REQUESTED", "REFERRED", "CLOSED"] as const;
    const status = validStatuses.includes(body.decision as typeof validStatuses[number])
      ? (body.decision as typeof validStatuses[number])
      : "UNDER_INVESTIGATION";

    await prisma.$transaction([
      prisma.sensitiveReport.update({
        where: { id: body.targetId },
        data: { status, handlerNote: reason }
      }),
      prisma.reportAccessLog.create({
        data: {
          reportId: body.targetId,
          viewerId: auth.userId,
          action: `STATUS_UPDATED_${status}`
        }
      })
    ]);
    return NextResponse.json({ status });
  }

  if (body.kind === "safety_alert" && body.title && body.summary && body.district && body.division) {
    if (!hasPermission(auth.role, "SAFETY_MODERATE")) {
      return NextResponse.json({ error: "Missing SAFETY_MODERATE permission." }, { status: 403 });
    }
    const alert = await prisma.safetyAlert.create({
      data: {
        division: sanitizeText(body.division, 40),
        district: sanitizeText(body.district, 40),
        title: sanitizeText(body.title, 120),
        summary: sanitizeText(body.summary, 600),
        severity: body.severity || "YELLOW"
      }
    });
    return NextResponse.json({ alert }, { status: 201 });
  }

  return NextResponse.json({ error: "Invalid moderation command." }, { status: 400 });
}

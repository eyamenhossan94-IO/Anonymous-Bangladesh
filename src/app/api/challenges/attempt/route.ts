import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const body = await req.json().catch(() => ({})) as {
    challengeId?: string;
    answers?: Array<{ questionId: string; districtName: string }>;
    responseTimeMs?: number;
    referralCode?: string;
  };
  if (!body.challengeId || !body.answers) {
    return NextResponse.json({ error: "challengeId and answers are required." }, { status: 400 });
  }

  const challenge = await prisma.districtChallenge.findUnique({
    where: { id: body.challengeId },
    include: { questions: true }
  });
  if (!challenge || !challenge.isActive) {
    return NextResponse.json({ error: "Challenge not found." }, { status: 404 });
  }

  let score = 0;
  const auth = await getAuthContext();
  for (const answer of body.answers) {
    const question = challenge.questions.find((item) => item.id === answer.questionId);
    if (!question) continue;
    const correct = question.districtName.toLowerCase() === answer.districtName.toLowerCase();
    if (correct) score++;
    if (auth) {
      await prisma.districtExplorationProgress.upsert({
        where: { profileId_districtName: { profileId: auth.profile.id, districtName: question.districtName } },
        create: {
          profileId: auth.profile.id,
          districtName: question.districtName,
          identifiedCorrectly: correct,
          attemptCount: 1
        },
        update: {
          identifiedCorrectly: correct,
          attemptCount: { increment: 1 }
        }
      });
    }
  }

  const attempt = await prisma.districtChallengeAttempt.create({
    data: {
      challengeId: challenge.id,
      profileId: auth?.profile.id,
      score,
      total: challenge.questions.length,
      totalAttempts: body.answers.length,
      responseTimeMs: body.responseTimeMs || 0,
      referralCode: body.referralCode
    }
  });

  if (body.referralCode) {
    await prisma.challengeReferral.updateMany({
      where: { code: body.referralCode },
      data: { joins: { increment: 1 } }
    });
  }

  return NextResponse.json({
    attemptId: attempt.id,
    score,
    total: challenge.questions.length
  });
}

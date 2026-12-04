import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthContext, verifySameOrigin } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const body = await req.json().catch(() => ({})) as {
    quizId?: string;
    answers?: Record<string, string>;
    referralCode?: string;
  };
  if (!body.quizId || !body.answers) {
    return NextResponse.json({ error: "quizId and answers are required." }, { status: 400 });
  }

  const quiz = await prisma.quiz.findUnique({
    where: { id: body.quizId },
    include: { questions: { include: { answers: true } }, results: true, rules: true }
  });
  if (!quiz || !quiz.isActive) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });

  const scores = new Map<string, number>();
  for (const question of quiz.questions) {
    const answerId = body.answers[question.id];
    const answer = question.answers.find((item) => item.id === answerId);
    if (answer) scores.set(answer.scoreKey, (scores.get(answer.scoreKey) || 0) + answer.scoreValue);
  }

  let winnerKey = quiz.results[0]?.key;
  let winnerScore = -1;
  for (const [key, score] of scores) {
    if (score > winnerScore) {
      winnerKey = key;
      winnerScore = score;
    }
  }

  const matched = quiz.rules.find((rule) =>
    rule.scoreKey === winnerKey && winnerScore >= rule.minScore && winnerScore <= rule.maxScore
  );
  winnerKey = matched?.resultKey || winnerKey;
  const result = quiz.results.find((item) => item.key === winnerKey) || quiz.results[0];
  if (!result) return NextResponse.json({ error: "Quiz has no configured result." }, { status: 500 });

  const auth = await getAuthContext();
  const attempt = await prisma.quizAttempt.create({
    data: {
      quizId: quiz.id,
      profileId: auth?.profile.id,
      resultId: result.id,
      answerData: JSON.stringify(body.answers),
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
    result: {
      key: result.key,
      title: result.title,
      description: result.description,
      strengths: result.strengths
    }
  });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");
  if (slug) {
    const quiz = await prisma.quiz.findUnique({
      where: { slug, isActive: true },
      include: {
        questions: { include: { answers: true }, orderBy: { sortOrder: "asc" } },
        results: { orderBy: { sortOrder: "asc" } }
      }
    });
    if (!quiz) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    return NextResponse.json({
      quiz: {
        id: quiz.id,
        slug: quiz.slug,
        title: quiz.title,
        description: quiz.description,
        category: quiz.category,
        questions: quiz.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          sortOrder: q.sortOrder,
          answers: q.answers.map((a) => ({ id: a.id, label: a.label }))
        }))
      }
    });
  }

  const quizzes = await prisma.quiz.findMany({
    where: { isActive: true },
    include: { _count: { select: { attempts: true } } },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json({ quizzes });
}


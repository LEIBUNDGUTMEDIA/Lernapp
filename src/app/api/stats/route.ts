import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [
    notesCount,
    flashcardsCount,
    dueCards,
    quizCount,
    recentReviews,
    recentAttempts,
  ] = await Promise.all([
    prisma.note.count(),
    prisma.flashcard.count(),
    prisma.flashcard.count({ where: { nextReview: { lte: new Date() } } }),
    prisma.quizQuestion.count(),
    prisma.flashcardReview.count({
      where: { reviewedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
    }),
    prisma.quizAttempt.findMany({
      where: { attemptedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      select: { isCorrect: true },
    }),
  ]);

  const quizCorrect = recentAttempts.filter((a) => a.isCorrect).length;
  const quizAccuracy =
    recentAttempts.length > 0 ? Math.round((quizCorrect / recentAttempts.length) * 100) : 0;

  return NextResponse.json({
    notesCount,
    flashcardsCount,
    dueCards,
    quizCount,
    recentReviews,
    quizAccuracy,
    quizAttempts: recentAttempts.length,
  });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const noteId = searchParams.get("noteId");

  const questions = await prisma.quizQuestion.findMany({
    where: noteId ? { noteId } : {},
    orderBy: { createdAt: "desc" },
    include: { note: { select: { title: true } } },
  });

  return NextResponse.json(
    questions.map((q) => ({ ...q, options: JSON.parse(q.options) }))
  );
}

export async function POST(req: NextRequest) {
  const { questionId, selectedIndex } = await req.json();

  const question = await prisma.quizQuestion.findUnique({ where: { id: questionId } });
  if (!question) return NextResponse.json({ error: "Frage nicht gefunden" }, { status: 404 });

  const isCorrect = selectedIndex === question.correctIndex;

  const attempt = await prisma.quizAttempt.create({
    data: { questionId, selectedIndex, isCorrect },
  });

  return NextResponse.json({
    ...attempt,
    isCorrect,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
  });
}

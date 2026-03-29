import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateQuiz } from "@/lib/anthropic";

export async function POST(req: NextRequest) {
  const { noteId, count = 5 } = await req.json();

  const note = await prisma.note.findUnique({ where: { id: noteId } });
  if (!note) return NextResponse.json({ error: "Notiz nicht gefunden" }, { status: 404 });

  try {
    const questions = await generateQuiz(note.content, note.title, count);

    const created = await prisma.$transaction(
      questions.map((q) =>
        prisma.quizQuestion.create({
          data: {
            noteId: note.id,
            question: q.question,
            options: JSON.stringify(q.options),
            correctIndex: q.correctIndex,
            explanation: q.explanation,
          },
        })
      )
    );

    return NextResponse.json({ success: true, count: created.length, questions: created });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "KI-Generierung fehlgeschlagen" }, { status: 500 });
  }
}

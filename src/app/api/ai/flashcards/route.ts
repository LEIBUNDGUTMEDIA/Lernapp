import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateFlashcards } from "@/lib/anthropic";

export async function POST(req: NextRequest) {
  const { noteId, count = 10 } = await req.json();

  const note = await prisma.note.findUnique({ where: { id: noteId } });
  if (!note) return NextResponse.json({ error: "Notiz nicht gefunden" }, { status: 404 });

  try {
    const cards = await generateFlashcards(note.content, note.title, count);

    const created = await prisma.$transaction(
      cards.map((card) =>
        prisma.flashcard.create({
          data: {
            noteId: note.id,
            question: card.question,
            answer: card.answer,
            nextReview: new Date(),
          },
        })
      )
    );

    return NextResponse.json({ success: true, count: created.length, flashcards: created });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "KI-Generierung fehlgeschlagen" }, { status: 500 });
  }
}

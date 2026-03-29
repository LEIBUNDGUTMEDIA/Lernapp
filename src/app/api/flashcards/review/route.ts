import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateNextReview } from "@/lib/spaced-repetition";

export async function POST(req: NextRequest) {
  const { flashcardId, quality } = await req.json();

  if (quality < 0 || quality > 5) {
    return NextResponse.json({ error: "Quality muss zwischen 0 und 5 liegen" }, { status: 400 });
  }

  const card = await prisma.flashcard.findUnique({ where: { id: flashcardId } });
  if (!card) return NextResponse.json({ error: "Karteikarte nicht gefunden" }, { status: 404 });

  const newState = calculateNextReview(
    {
      easeFactor: card.easeFactor,
      interval: card.interval,
      repetitions: card.repetitions,
      nextReview: card.nextReview,
    },
    quality
  );

  const [updated] = await prisma.$transaction([
    prisma.flashcard.update({
      where: { id: flashcardId },
      data: {
        easeFactor: newState.easeFactor,
        interval: newState.interval,
        repetitions: newState.repetitions,
        nextReview: newState.nextReview,
        lastReview: new Date(),
      },
    }),
    prisma.flashcardReview.create({
      data: { flashcardId, quality },
    }),
  ]);

  return NextResponse.json(updated);
}

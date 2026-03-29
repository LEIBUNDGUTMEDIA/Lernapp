import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const noteId = searchParams.get("noteId");
  const dueOnly = searchParams.get("due") === "true";

  const where: Record<string, unknown> = {};
  if (noteId) where.noteId = noteId;
  if (dueOnly) where.nextReview = { lte: new Date() };

  const cards = await prisma.flashcard.findMany({
    where,
    orderBy: { nextReview: "asc" },
    include: { note: { select: { title: true, subject: true } } },
  });

  return NextResponse.json(cards);
}

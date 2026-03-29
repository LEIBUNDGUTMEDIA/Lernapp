import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const note = await prisma.note.findUnique({
    where: { id: params.id },
    include: { flashcards: true, quizQuestions: true, summaries: true },
  });
  if (!note) return NextResponse.json({ error: "Notiz nicht gefunden" }, { status: 404 });
  return NextResponse.json(note);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  await prisma.note.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}

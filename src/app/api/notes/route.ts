import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const notes = await prisma.note.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { flashcards: true, quizQuestions: true, summaries: true },
      },
    },
  });
  return NextResponse.json(notes);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, content, subject, source } = body;

  if (!title || !content) {
    return NextResponse.json({ error: "Titel und Inhalt sind erforderlich" }, { status: 400 });
  }

  const note = await prisma.note.create({
    data: { title, content, subject: subject ?? "Allgemein", source: source ?? "upload" },
  });
  return NextResponse.json(note, { status: 201 });
}

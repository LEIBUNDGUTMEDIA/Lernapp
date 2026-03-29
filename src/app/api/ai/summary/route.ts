import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateSummary } from "@/lib/anthropic";

export async function POST(req: NextRequest) {
  const { noteId } = await req.json();

  const note = await prisma.note.findUnique({ where: { id: noteId } });
  if (!note) return NextResponse.json({ error: "Notiz nicht gefunden" }, { status: 404 });

  try {
    const summary = await generateSummary(note.content, note.title);

    const created = await prisma.summary.create({
      data: {
        noteId: note.id,
        content: summary.content,
        keyPoints: JSON.stringify(summary.keyPoints),
      },
    });

    return NextResponse.json({ ...created, keyPoints: summary.keyPoints });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "KI-Generierung fehlgeschlagen" }, { status: 500 });
  }
}

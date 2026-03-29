import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "Keine Datei hochgeladen" }, { status: 400 });
  }

  const filename = file.name;
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  // .note-Datei: an Python-Service weiterleiten
  if (filename.endsWith(".note")) {
    const icloudUrl = process.env.ICLOUD_SYNC_URL ?? "http://localhost:8000";
    try {
      const parseForm = new FormData();
      parseForm.append("filename", filename);
      parseForm.append("content", new Blob([buffer]));

      const response = await fetch(`${icloudUrl}/parse-upload?filename=${encodeURIComponent(filename)}`, {
        method: "POST",
        body: buffer,
        headers: { "Content-Type": "application/octet-stream" },
      });

      if (!response.ok) {
        return NextResponse.json({ error: "Fehler beim Parsen der .note-Datei" }, { status: 422 });
      }

      const parsed = await response.json();
      const note = await prisma.note.create({
        data: {
          title: parsed.title,
          content: parsed.content,
          subject: parsed.subject ?? "Allgemein",
          source: "upload",
        },
      });
      return NextResponse.json(note, { status: 201 });
    } catch {
      return NextResponse.json(
        { error: "Python-Service nicht erreichbar. Bitte den iCloud-Sync-Service starten." },
        { status: 503 }
      );
    }
  }

  // PDF/TXT/RTF: Text direkt extrahieren
  if (filename.endsWith(".txt") || filename.endsWith(".md")) {
    const content = buffer.toString("utf-8");
    const note = await prisma.note.create({
      data: {
        title: filename.replace(/\.[^/.]+$/, ""),
        content,
        subject: "Allgemein",
        source: "upload",
      },
    });
    return NextResponse.json(note, { status: 201 });
  }

  return NextResponse.json(
    { error: "Nur .note, .txt und .md Dateien werden unterstützt" },
    { status: 400 }
  );
}

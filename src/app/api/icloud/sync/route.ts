import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { appleId, password } = body;

  if (!appleId || !password) {
    return NextResponse.json({ error: "Apple ID und Passwort erforderlich" }, { status: 400 });
  }

  const icloudUrl = process.env.ICLOUD_SYNC_URL ?? "http://localhost:8000";

  try {
    const response = await fetch(`${icloudUrl}/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apple_id: appleId,
        password,
        cookie_dir: "/tmp/icloud_cookies",
      }),
    });

    const result = await response.json();

    if (!result.success) {
      return NextResponse.json(result, { status: 422 });
    }

    // Notizen in Datenbank speichern
    let created = 0;
    for (const note of result.notes ?? []) {
      const existing = await prisma.note.findFirst({
        where: { title: note.title, source: "icloud" },
      });

      if (existing) {
        await prisma.note.update({
          where: { id: existing.id },
          data: { content: note.content, updatedAt: new Date() },
        });
      } else {
        await prisma.note.create({
          data: {
            title: note.title,
            content: note.content,
            subject: note.subject ?? "Allgemein",
            source: "icloud",
            rawFilePath: note.file_path,
          },
        });
        created++;
      }
    }

    // iCloud-Konfiguration speichern (ohne Passwort)
    await prisma.iCloudConfig.upsert({
      where: { id: "default" },
      create: { appleId, lastSync: new Date() },
      update: { appleId, lastSync: new Date() },
    });

    return NextResponse.json({
      success: true,
      message: `${created} neue Notiz(en) importiert, ${(result.notes?.length ?? 0) - created} aktualisiert.`,
      total: result.notes?.length ?? 0,
    });
  } catch {
    return NextResponse.json(
      {
        error: "iCloud-Sync-Service nicht erreichbar. Bitte den Python-Service starten.",
        hint: "cd python && pip install -r requirements.txt && python main.py",
      },
      { status: 503 }
    );
  }
}

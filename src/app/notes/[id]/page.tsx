"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Sparkles, Brain, HelpCircle } from "lucide-react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";

interface Summary {
  id: string;
  content: string;
  keyPoints: string;
  createdAt: string;
}

interface Note {
  id: string;
  title: string;
  subject: string;
  content: string;
  summaries: Summary[];
  _count?: { flashcards: number; quizQuestions: number };
}

export default function NoteDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [note, setNote] = useState<Note | null>(null);
  const [generating, setGenerating] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/notes/${params.id}`)
      .then((r) => r.json())
      .then(setNote);
  }, [params.id]);

  const generate = async (type: "flashcards" | "quiz" | "summary") => {
    if (!note) return;
    setGenerating(type);
    await fetch(`/api/ai/${type}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ noteId: note.id, count: type === "flashcards" ? 10 : 5 }),
    });
    const updated = await fetch(`/api/notes/${note.id}`).then((r) => r.json());
    setNote(updated);
    setGenerating(null);
  };

  if (!note) return <div className="text-center py-12 text-slate-400">Lade...</div>;

  const latestSummary = note.summaries?.[0];
  const keyPoints: string[] = latestSummary ? JSON.parse(latestSummary.keyPoints) : [];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="btn-ghost">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{note.title}</h1>
          <span className="text-sm text-slate-500">{note.subject}</span>
        </div>
      </div>

      {/* Aktionen */}
      <div className="flex gap-3 mb-6">
        <button onClick={() => generate("flashcards")} className="btn-primary" disabled={!!generating}>
          <Brain className="w-4 h-4" />
          {generating === "flashcards" ? "Generiere..." : "Karteikarten"}
        </button>
        <button onClick={() => generate("quiz")} className="btn-primary" disabled={!!generating}>
          <HelpCircle className="w-4 h-4" />
          {generating === "quiz" ? "Generiere..." : "Quiz"}
        </button>
        <button onClick={() => generate("summary")} className="btn-secondary" disabled={!!generating}>
          <Sparkles className="w-4 h-4" />
          {generating === "summary" ? "Generiere..." : "Zusammenfassung"}
        </button>
        {(note._count?.flashcards ?? 0) > 0 && (
          <Link href={`/flashcards?noteId=${note.id}`} className="btn-secondary">
            <Brain className="w-4 h-4" />
            {note._count?.flashcards} Karteikarten lernen
          </Link>
        )}
        {(note._count?.quizQuestions ?? 0) > 0 && (
          <Link href={`/quiz?noteId=${note.id}`} className="btn-secondary">
            <HelpCircle className="w-4 h-4" />
            Quiz starten
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notizinhalt */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="font-semibold text-slate-900 mb-4">Notizinhalt</h2>
            <div className="prose prose-slate prose-sm max-w-none">
              <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans">{note.content}</pre>
            </div>
          </div>

          {latestSummary && (
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary-500" />
                KI-Zusammenfassung
              </h2>
              <div className="prose prose-slate prose-sm max-w-none">
                <ReactMarkdown>{latestSummary.content}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>

        {/* Kernpunkte */}
        <div>
          {keyPoints.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-slate-900 mb-4">Kernpunkte</h2>
              <ul className="space-y-2">
                {keyPoints.map((point, i) => (
                  <li key={i} className="flex gap-2 text-sm text-slate-700">
                    <span className="w-5 h-5 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

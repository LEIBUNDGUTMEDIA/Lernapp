"use client";

import { useEffect, useState, useRef } from "react";
import { Plus, Upload, Trash2, FileText, Sparkles, ChevronRight } from "lucide-react";
import Link from "next/link";

interface Note {
  id: string;
  title: string;
  subject: string;
  content: string;
  source: string;
  createdAt: string;
  _count?: { flashcards: number; quizQuestions: number; summaries: number };
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", subject: "", content: "" });
  const fileRef = useRef<HTMLInputElement>(null);

  const loadNotes = () => {
    fetch("/api/notes")
      .then((r) => r.json())
      .then(setNotes)
      .finally(() => setLoading(false));
  };

  useEffect(loadNotes, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/notes/upload", { method: "POST", body: form });
    if (res.ok) {
      loadNotes();
    } else {
      const err = await res.json();
      alert(err.error ?? "Upload fehlgeschlagen");
    }
    setUploading(false);
    e.target.value = "";
  };

  const handleCreate = async () => {
    if (!form.title || !form.content) return;
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      loadNotes();
      setForm({ title: "", subject: "", content: "" });
      setShowForm(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Notiz wirklich löschen? Alle zugehörigen Karteikarten und Fragen werden ebenfalls gelöscht.")) return;
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
    setNotes((n) => n.filter((x) => x.id !== id));
  };

  const generateAll = async (noteId: string) => {
    setGenerating(noteId);
    await Promise.all([
      fetch("/api/ai/flashcards", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ noteId, count: 10 }) }),
      fetch("/api/ai/quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ noteId, count: 5 }) }),
      fetch("/api/ai/summary", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ noteId }) }),
    ]);
    setGenerating(null);
    loadNotes();
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Notizen</h1>
          <p className="text-slate-500 mt-1">Importiere deine Notability-Notizen und generiere Lernmaterial.</p>
        </div>
        <div className="flex gap-3">
          <input ref={fileRef} type="file" accept=".note,.txt,.md" className="hidden" onChange={handleUpload} />
          <button onClick={() => fileRef.current?.click()} className="btn-secondary" disabled={uploading}>
            <Upload className="w-4 h-4" />
            {uploading ? "Hochladen..." : "Datei hochladen"}
          </button>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Neue Notiz
          </button>
        </div>
      </div>

      {/* Erstell-Formular */}
      {showForm && (
        <div className="card mb-6">
          <h2 className="font-semibold text-slate-900 mb-4">Notiz manuell erstellen</h2>
          <div className="space-y-3">
            <input
              className="input"
              placeholder="Titel (z.B. Kapitel 3: Elektrodynamik)"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
            <input
              className="input"
              placeholder="Fach (z.B. Physik)"
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
            />
            <textarea
              className="input min-h-40 resize-y"
              placeholder="Lerninhalt hier einfügen..."
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
            />
            <div className="flex gap-3">
              <button onClick={handleCreate} className="btn-primary" disabled={!form.title || !form.content}>
                Erstellen
              </button>
              <button onClick={() => setShowForm(false)} className="btn-secondary">Abbrechen</button>
            </div>
          </div>
        </div>
      )}

      {/* Notizen-Liste */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Lade Notizen...</div>
      ) : notes.length === 0 ? (
        <div className="card text-center py-12">
          <FileText className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">Noch keine Notizen</p>
          <p className="text-slate-400 text-sm mt-1">Lade eine .note-Datei hoch oder erstelle eine neue Notiz.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onDelete={handleDelete}
              onGenerate={generateAll}
              generating={generating === note.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function NoteCard({
  note,
  onDelete,
  onGenerate,
  generating,
}: {
  note: Note;
  onDelete: (id: string) => void;
  onGenerate: (id: string) => void;
  generating: boolean;
}) {
  const hasContent = (note._count?.flashcards ?? 0) > 0 || (note._count?.quizQuestions ?? 0) > 0;

  return (
    <div className="card flex items-center gap-4">
      <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center flex-shrink-0">
        <FileText className="w-5 h-5 text-primary-600" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-slate-900 truncate">{note.title}</h3>
          <span className="badge bg-slate-100 text-slate-600">{note.subject}</span>
          {note.source === "icloud" && <span className="badge bg-blue-50 text-blue-600">iCloud</span>}
        </div>
        <p className="text-sm text-slate-400 mt-0.5 truncate">{note.content.slice(0, 120)}...</p>
        <div className="flex gap-3 mt-1 text-xs text-slate-400">
          <span>{note._count?.flashcards ?? 0} Karteikarten</span>
          <span>{note._count?.quizQuestions ?? 0} Quizfragen</span>
          <span>{note._count?.summaries ?? 0} Zusammenfassungen</span>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {!hasContent && (
          <button
            onClick={() => onGenerate(note.id)}
            disabled={generating}
            className="btn-primary text-sm py-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generating ? "Generiere..." : "KI generieren"}
          </button>
        )}
        {hasContent && (
          <button
            onClick={() => onGenerate(note.id)}
            disabled={generating}
            className="btn-secondary text-sm py-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generating ? "Generiere..." : "Neu generieren"}
          </button>
        )}
        <Link href={`/notes/${note.id}`} className="btn-ghost text-sm py-1.5">
          <ChevronRight className="w-4 h-4" />
        </Link>
        <button onClick={() => onDelete(note.id)} className="btn-ghost text-sm py-1.5 text-red-500 hover:bg-red-50">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

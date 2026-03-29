"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Brain, RotateCcw, Check, X, ChevronLeft, ChevronRight } from "lucide-react";
import clsx from "clsx";

interface Flashcard {
  id: string;
  question: string;
  answer: string;
  interval: number;
  repetitions: number;
  nextReview: string;
  note: { title: string; subject: string };
}

type StudyPhase = "front" | "back" | "rating";

const QUALITY_OPTIONS = [
  { value: 0, label: "Vergessen", color: "bg-red-100 text-red-700 border-red-200" },
  { value: 2, label: "Schwer", color: "bg-orange-100 text-orange-700 border-orange-200" },
  { value: 3, label: "Mittel", color: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  { value: 5, label: "Perfekt", color: "bg-green-100 text-green-700 border-green-200" },
];

export default function FlashcardsPage() {
  const searchParams = useSearchParams();
  const noteId = searchParams.get("noteId");

  const [cards, setCards] = useState<Flashcard[]>([]);
  const [dueCards, setDueCards] = useState<Flashcard[]>([]);
  const [current, setCurrent] = useState(0);
  const [phase, setPhase] = useState<StudyPhase>("front");
  const [sessionStats, setSessionStats] = useState({ reviewed: 0, correct: 0 });
  const [mode, setMode] = useState<"due" | "all">("due");
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);

  const loadCards = useCallback(() => {
    const params = new URLSearchParams();
    if (noteId) params.set("noteId", noteId);
    if (mode === "due") params.set("due", "true");

    fetch(`/api/flashcards?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setCards(data);
        setDueCards(mode === "due" ? data : data.filter((c: Flashcard) => new Date(c.nextReview) <= new Date()));
        setCurrent(0);
        setPhase("front");
        setFinished(false);
        setLoading(false);
      });
  }, [noteId, mode]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const activeCards = mode === "due" ? cards : cards;
  const card = activeCards[current];

  const handleRate = async (quality: number) => {
    if (!card) return;
    await fetch("/api/flashcards/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flashcardId: card.id, quality }),
    });

    setSessionStats((s) => ({
      reviewed: s.reviewed + 1,
      correct: s.correct + (quality >= 3 ? 1 : 0),
    }));

    if (current + 1 >= activeCards.length) {
      setFinished(true);
    } else {
      setCurrent((c) => c + 1);
      setPhase("front");
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Lade Karteikarten...</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Karteikarten</h1>
          <p className="text-slate-500 mt-1">
            {dueCards.length} fällig · {cards.length} gesamt
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setMode("due")}
            className={clsx("btn-secondary text-sm", mode === "due" && "bg-primary-50 border-primary-200 text-primary-700")}
          >
            Fällige
          </button>
          <button
            onClick={() => setMode("all")}
            className={clsx("btn-secondary text-sm", mode === "all" && "bg-primary-50 border-primary-200 text-primary-700")}
          >
            Alle
          </button>
        </div>
      </div>

      {activeCards.length === 0 ? (
        <div className="card text-center py-16">
          <Brain className="w-16 h-16 text-slate-200 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-700">Keine fälligen Karteikarten</h2>
          <p className="text-slate-400 mt-2">
            {mode === "due"
              ? "Super! Alle Karteikarten sind auf dem neuesten Stand."
              : "Importiere Notizen und generiere Karteikarten, um zu beginnen."}
          </p>
          {mode === "due" && (
            <button onClick={() => setMode("all")} className="btn-secondary mt-4 mx-auto">
              Alle Karten anzeigen
            </button>
          )}
        </div>
      ) : finished ? (
        <SessionSummary
          stats={sessionStats}
          onRestart={() => {
            loadCards();
            setSessionStats({ reviewed: 0, correct: 0 });
          }}
        />
      ) : (
        <>
          {/* Fortschritt */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-500 rounded-full transition-all"
                style={{ width: `${((current) / activeCards.length) * 100}%` }}
              />
            </div>
            <span className="text-sm text-slate-500 whitespace-nowrap">
              {current + 1} / {activeCards.length}
            </span>
          </div>

          {/* Karte */}
          <div className="card min-h-64 flex flex-col cursor-pointer" onClick={() => phase === "front" && setPhase("back")}>
            <div className="flex items-center justify-between mb-4">
              <span className="badge bg-primary-50 text-primary-700">{card.note.subject}</span>
              <span className="text-xs text-slate-400">{card.note.title}</span>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
              <p className="text-lg font-medium text-slate-900 mb-6">{card.question}</p>

              {phase === "front" && (
                <button className="btn-secondary" onClick={(e) => { e.stopPropagation(); setPhase("back"); }}>
                  Antwort zeigen
                </button>
              )}

              {(phase === "back" || phase === "rating") && (
                <div className="border-t border-slate-100 pt-6 w-full">
                  <p className="text-slate-700">{card.answer}</p>
                </div>
              )}
            </div>
          </div>

          {/* Bewertung */}
          {phase === "back" && (
            <div className="mt-4">
              <p className="text-sm text-slate-500 text-center mb-3">Wie gut hast du die Antwort gewusst?</p>
              <div className="grid grid-cols-4 gap-2">
                {QUALITY_OPTIONS.map(({ value, label, color }) => (
                  <button
                    key={value}
                    onClick={() => handleRate(value)}
                    className={clsx(
                      "py-3 rounded-xl border font-medium text-sm transition-transform hover:scale-105",
                      color
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-6">
            <button
              onClick={() => { setCurrent((c) => Math.max(0, c - 1)); setPhase("front"); }}
              disabled={current === 0}
              className="btn-ghost"
            >
              <ChevronLeft className="w-4 h-4" />
              Zurück
            </button>
            <button
              onClick={() => { setCurrent((c) => Math.min(activeCards.length - 1, c + 1)); setPhase("front"); }}
              disabled={current === activeCards.length - 1}
              className="btn-ghost"
            >
              Überspringen
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function SessionSummary({
  stats,
  onRestart,
}: {
  stats: { reviewed: number; correct: number };
  onRestart: () => void;
}) {
  const pct = stats.reviewed > 0 ? Math.round((stats.correct / stats.reviewed) * 100) : 0;
  return (
    <div className="card text-center py-12">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <Check className="w-8 h-8 text-green-600" />
      </div>
      <h2 className="text-2xl font-bold text-slate-900">Sitzung abgeschlossen!</h2>
      <p className="text-slate-500 mt-2">
        {stats.reviewed} Karten gelernt · {pct}% richtig beantwortet
      </p>
      <div className="flex gap-3 justify-center mt-6">
        <button onClick={onRestart} className="btn-primary">
          <RotateCcw className="w-4 h-4" />
          Nochmals
        </button>
      </div>
    </div>
  );
}

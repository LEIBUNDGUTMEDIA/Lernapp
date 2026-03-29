"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { HelpCircle, Check, X, RotateCcw } from "lucide-react";
import clsx from "clsx";

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string | null;
  note: { title: string };
}

interface AttemptResult {
  isCorrect: boolean;
  correctIndex: number;
  explanation: string | null;
}

export default function QuizPage() {
  const searchParams = useSearchParams();
  const noteId = searchParams.get("noteId");

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [sessionStats, setSessionStats] = useState({ answered: 0, correct: 0 });
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadQuestions = useCallback(() => {
    const params = new URLSearchParams();
    if (noteId) params.set("noteId", noteId);
    fetch(`/api/quiz?${params}`)
      .then((r) => r.json())
      .then((data) => {
        // Shuffle
        const shuffled = [...data].sort(() => Math.random() - 0.5);
        setQuestions(shuffled);
        setCurrent(0);
        setSelected(null);
        setResult(null);
        setFinished(false);
        setSessionStats({ answered: 0, correct: 0 });
        setLoading(false);
      });
  }, [noteId]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const question = questions[current];

  const handleSelect = async (index: number) => {
    if (selected !== null) return;
    setSelected(index);

    const res = await fetch("/api/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: question.id, selectedIndex: index }),
    });
    const data: AttemptResult = await res.json();
    setResult(data);
    setSessionStats((s) => ({
      answered: s.answered + 1,
      correct: s.correct + (data.isCorrect ? 1 : 0),
    }));
  };

  const handleNext = () => {
    if (current + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrent((c) => c + 1);
      setSelected(null);
      setResult(null);
    }
  };

  if (loading) return <div className="text-center py-12 text-slate-400">Lade Quiz...</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Quiz</h1>
        <p className="text-slate-500 mt-1">{questions.length} Fragen verfügbar</p>
      </div>

      {questions.length === 0 ? (
        <div className="card text-center py-16">
          <HelpCircle className="w-16 h-16 text-slate-200 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-700">Keine Quizfragen</h2>
          <p className="text-slate-400 mt-2">Generiere zuerst Quizfragen aus deinen Notizen.</p>
        </div>
      ) : finished ? (
        <QuizSummary stats={sessionStats} onRestart={loadQuestions} />
      ) : (
        <>
          {/* Fortschritt */}
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-violet-500 rounded-full transition-all"
                style={{ width: `${(current / questions.length) * 100}%` }}
              />
            </div>
            <span className="text-sm text-slate-500">
              {current + 1} / {questions.length}
            </span>
          </div>

          {/* Frage */}
          <div className="card mb-4">
            <div className="flex items-center justify-between mb-4">
              <span className="badge bg-violet-50 text-violet-700">Frage {current + 1}</span>
              <span className="text-xs text-slate-400">{question.note.title}</span>
            </div>
            <p className="text-lg font-medium text-slate-900">{question.question}</p>
          </div>

          {/* Antwortoptionen */}
          <div className="space-y-3 mb-6">
            {question.options.map((option, i) => {
              let style = "bg-white border-slate-200 text-slate-700 hover:bg-slate-50";
              if (selected !== null) {
                if (i === result?.correctIndex) {
                  style = "bg-green-50 border-green-300 text-green-800";
                } else if (i === selected && !result?.isCorrect) {
                  style = "bg-red-50 border-red-300 text-red-800";
                } else {
                  style = "bg-slate-50 border-slate-200 text-slate-400";
                }
              }

              return (
                <button
                  key={i}
                  onClick={() => handleSelect(i)}
                  disabled={selected !== null}
                  className={clsx(
                    "w-full flex items-center gap-3 p-4 rounded-xl border text-left transition-colors",
                    style
                  )}
                >
                  <span className="w-7 h-7 rounded-full border-2 border-current flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span>{option}</span>
                  {selected !== null && i === result?.correctIndex && (
                    <Check className="w-4 h-4 text-green-600 ml-auto" />
                  )}
                  {selected !== null && i === selected && !result?.isCorrect && (
                    <X className="w-4 h-4 text-red-500 ml-auto" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Erklärung & Weiter */}
          {result && (
            <div className="space-y-4">
              {result.explanation && (
                <div className={clsx(
                  "p-4 rounded-xl",
                  result.isCorrect ? "bg-green-50 text-green-800" : "bg-orange-50 text-orange-800"
                )}>
                  <p className="font-medium mb-1">
                    {result.isCorrect ? "Richtig!" : "Nicht ganz..."}
                  </p>
                  <p className="text-sm">{result.explanation}</p>
                </div>
              )}
              <button onClick={handleNext} className="btn-primary w-full justify-center">
                {current + 1 < questions.length ? "Weiter" : "Ergebnis anzeigen"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function QuizSummary({
  stats,
  onRestart,
}: {
  stats: { answered: number; correct: number };
  onRestart: () => void;
}) {
  const pct = stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const emoji = pct >= 80 ? "🎉" : pct >= 60 ? "👍" : "📚";

  return (
    <div className="card text-center py-12">
      <div className="text-5xl mb-4">{emoji}</div>
      <h2 className="text-2xl font-bold text-slate-900">{pct}% richtig</h2>
      <p className="text-slate-500 mt-2">
        {stats.correct} von {stats.answered} Fragen korrekt beantwortet
      </p>
      <div className="w-48 mx-auto mt-6">
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={clsx(
              "h-full rounded-full transition-all",
              pct >= 80 ? "bg-green-500" : pct >= 60 ? "bg-yellow-500" : "bg-red-500"
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <button onClick={onRestart} className="btn-primary mt-6 mx-auto">
        <RotateCcw className="w-4 h-4" />
        Nochmals
      </button>
    </div>
  );
}

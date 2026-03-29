"use client";

import { useEffect, useState } from "react";
import { Calendar, Brain, Clock, TrendingUp } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";

interface Flashcard {
  id: string;
  question: string;
  interval: number;
  repetitions: number;
  easeFactor: number;
  nextReview: string;
  lastReview: string | null;
  note: { title: string; subject: string };
}

interface DayGroup {
  label: string;
  date: string;
  cards: Flashcard[];
}

export default function StudyPlanPage() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/flashcards")
      .then((r) => r.json())
      .then((data) => {
        setCards(data);
        setLoading(false);
      });
  }, []);

  // Gruppiere Karten nach Fälligkeitstag
  const grouped: DayGroup[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dayMap = new Map<string, Flashcard[]>();
  cards.forEach((card) => {
    const d = new Date(card.nextReview);
    d.setHours(0, 0, 0, 0);
    const key = d.toISOString().slice(0, 10);
    if (!dayMap.has(key)) dayMap.set(key, []);
    dayMap.get(key)!.push(card);
  });

  // Zeige nächste 14 Tage
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const dayCards = dayMap.get(key) ?? [];

    let label: string;
    if (i === 0) label = "Heute";
    else if (i === 1) label = "Morgen";
    else {
      label = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "short" });
    }

    grouped.push({ label, date: key, cards: dayCards });
  }

  // Karten ohne geplante Wiederholung (noch nie gelernt)
  const unlearned = cards.filter((c) => c.repetitions === 0);
  const dueToday = grouped[0].cards;
  const learnedCount = cards.filter((c) => c.repetitions > 0).length;
  const avgInterval = cards.length > 0
    ? Math.round(cards.reduce((s, c) => s + c.interval, 0) / cards.length)
    : 0;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Lernplan</h1>
        <p className="text-slate-500 mt-1">Dein Wiederholungsplan basierend auf dem SM-2-Algorithmus.</p>
      </div>

      {/* Statistiken */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatBox icon={Brain} label="Gesamt" value={cards.length} color="bg-primary-50 text-primary-600" />
        <StatBox icon={Clock} label="Heute fällig" value={dueToday.length} color="bg-orange-50 text-orange-600" />
        <StatBox icon={TrendingUp} label="Gelernt" value={learnedCount} color="bg-green-50 text-green-600" />
        <StatBox icon={Calendar} label="Ø Intervall (Tage)" value={avgInterval} color="bg-violet-50 text-violet-600" />
      </div>

      {/* CTA wenn heute Karten fällig */}
      {dueToday.length > 0 && (
        <div className="card bg-primary-50 border-primary-100 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-primary-900">
                {dueToday.length} Karte{dueToday.length !== 1 ? "n" : ""} für heute!
              </h2>
              <p className="text-sm text-primary-700 mt-0.5">Starte jetzt deine Lernsitzung.</p>
            </div>
            <Link href="/flashcards" className="btn-primary">
              Jetzt lernen
            </Link>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-400">Lade Lernplan...</div>
      ) : cards.length === 0 ? (
        <div className="card text-center py-12">
          <Calendar className="w-12 h-12 text-slate-200 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">Noch kein Lernplan</p>
          <p className="text-slate-400 text-sm mt-1">Importiere Notizen und generiere Karteikarten, um zu beginnen.</p>
          <Link href="/notes" className="btn-primary mt-4 mx-auto">Zu den Notizen</Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Ungelernte Karten */}
          {unlearned.length > 0 && (
            <div>
              <h2 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 bg-slate-300 rounded-full" />
                Noch nie gelernt ({unlearned.length})
              </h2>
              <div className="space-y-2">
                {unlearned.slice(0, 5).map((card) => (
                  <CardRow key={card.id} card={card} dimmed />
                ))}
                {unlearned.length > 5 && (
                  <p className="text-sm text-slate-400 pl-2">… und {unlearned.length - 5} weitere</p>
                )}
              </div>
            </div>
          )}

          {/* Tagesweise Gruppen */}
          {grouped.map((group, i) => (
            <div key={group.date}>
              <h2 className={clsx(
                "font-semibold mb-3 flex items-center gap-2",
                i === 0 ? "text-primary-700" : "text-slate-700"
              )}>
                <span className={clsx(
                  "w-2 h-2 rounded-full",
                  group.cards.length === 0 ? "bg-slate-200" : i === 0 ? "bg-primary-500" : "bg-emerald-400"
                )} />
                {group.label}
                <span className="text-sm font-normal text-slate-400 ml-1">
                  ({group.cards.length} Karte{group.cards.length !== 1 ? "n" : ""})
                </span>
              </h2>
              {group.cards.length > 0 ? (
                <div className="space-y-2">
                  {group.cards.map((card) => (
                    <CardRow key={card.id} card={card} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-300 pl-4">Kein Lernstoff geplant</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatBox({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="card">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-sm text-slate-500">{label}</div>
    </div>
  );
}

function CardRow({ card, dimmed = false }: { card: Flashcard; dimmed?: boolean }) {
  return (
    <div className={clsx("card py-3 px-4 flex items-center gap-3", dimmed && "opacity-60")}>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-800 truncate">{card.question}</p>
        <p className="text-xs text-slate-400 mt-0.5">{card.note.subject} · {card.note.title}</p>
      </div>
      <div className="flex items-center gap-3 text-xs text-slate-400 flex-shrink-0">
        <span>Intervall: {card.interval}d</span>
        <span>Wdh.: {card.repetitions}×</span>
        <span className={clsx(
          "badge",
          card.easeFactor >= 2.5 ? "bg-green-50 text-green-600" : "bg-orange-50 text-orange-600"
        )}>
          EF {card.easeFactor.toFixed(1)}
        </span>
      </div>
    </div>
  );
}

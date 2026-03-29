"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Brain, FileText, HelpCircle, Clock, TrendingUp, BookOpen } from "lucide-react";

interface Stats {
  notesCount: number;
  flashcardsCount: number;
  dueCards: number;
  quizCount: number;
  recentReviews: number;
  quizAccuracy: number;
  quizAttempts: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then(setStats)
      .catch(console.error);
  }, []);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Guten Lerntag!</h1>
        <p className="text-slate-500 mt-1">Hier ist dein Lernfortschritt auf einen Blick.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={FileText}
          label="Notizen"
          value={stats?.notesCount ?? "–"}
          color="blue"
          href="/notes"
        />
        <StatCard
          icon={Brain}
          label="Karteikarten"
          value={stats?.flashcardsCount ?? "–"}
          color="purple"
          href="/flashcards"
        />
        <StatCard
          icon={Clock}
          label="Fällig heute"
          value={stats?.dueCards ?? "–"}
          color={stats && stats.dueCards > 0 ? "orange" : "green"}
          href="/flashcards"
        />
        <StatCard
          icon={HelpCircle}
          label="Quizfragen"
          value={stats?.quizCount ?? "–"}
          color="teal"
          href="/quiz"
        />
      </div>

      {/* Wochenübersicht */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary-500" />
            Diese Woche
          </h2>
          <div className="space-y-3">
            <ProgressRow label="Karteikarten wiederholt" value={stats?.recentReviews ?? 0} max={50} color="bg-primary-500" />
            <ProgressRow label="Quiz-Genauigkeit" value={stats?.quizAccuracy ?? 0} max={100} color="bg-emerald-500" unit="%" />
            <ProgressRow label="Quiz-Versuche" value={stats?.quizAttempts ?? 0} max={30} color="bg-violet-500" />
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary-500" />
            Schnellstart
          </h2>
          <div className="space-y-3">
            {stats && stats.dueCards > 0 && (
              <QuickAction
                href="/flashcards"
                label={`${stats.dueCards} fällige Karteikarte${stats.dueCards !== 1 ? "n" : ""} lernen`}
                color="bg-orange-50 border-orange-200 text-orange-700"
              />
            )}
            <QuickAction href="/notes" label="Neue Notiz importieren" color="bg-blue-50 border-blue-200 text-blue-700" />
            <QuickAction href="/quiz" label="Quiz starten" color="bg-violet-50 border-violet-200 text-violet-700" />
            <QuickAction href="/icloud" label="iCloud synchronisieren" color="bg-slate-50 border-slate-200 text-slate-700" />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
  href,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color: string;
  href: string;
}) {
  const colors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
    green: "bg-green-50 text-green-600",
    teal: "bg-teal-50 text-teal-600",
  };

  return (
    <Link href={href} className="card hover:shadow-md transition-shadow cursor-pointer block">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-2xl font-bold text-slate-900">{value}</div>
      <div className="text-sm text-slate-500 mt-0.5">{label}</div>
    </Link>
  );
}

function ProgressRow({
  label,
  value,
  max,
  color,
  unit = "",
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  unit?: string;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-slate-600">{label}</span>
        <span className="font-medium text-slate-800">
          {value}{unit}
        </span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function QuickAction({ href, label, color }: { href: string; label: string; color: string }) {
  return (
    <Link
      href={href}
      className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-medium transition-opacity hover:opacity-80 ${color}`}
    >
      {label}
      <span>→</span>
    </Link>
  );
}

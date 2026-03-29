"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Brain, HelpCircle, Calendar, FileText, Cloud } from "lucide-react";
import clsx from "clsx";

const navItems = [
  { href: "/", label: "Dashboard", icon: BookOpen },
  { href: "/notes", label: "Notizen", icon: FileText },
  { href: "/flashcards", label: "Karteikarten", icon: Brain },
  { href: "/quiz", label: "Quiz", icon: HelpCircle },
  { href: "/study-plan", label: "Lernplan", icon: Calendar },
  { href: "/icloud", label: "iCloud Sync", icon: Cloud },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-100 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 leading-tight">Lernapp</h1>
            <p className="text-xs text-slate-500">Prüfungsvorbereitung</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors",
                active
                  ? "bg-primary-50 text-primary-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <Icon className={clsx("w-4 h-4", active ? "text-primary-600" : "text-slate-400")} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-slate-100">
        <p className="text-xs text-slate-400 text-center">Powered by Claude AI</p>
      </div>
    </aside>
  );
}

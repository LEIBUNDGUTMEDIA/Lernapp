"use client";

import { useState } from "react";
import { Cloud, RefreshCw, CheckCircle, AlertCircle, Info } from "lucide-react";

export default function ICloudPage() {
  const [appleId, setAppleId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success?: boolean; message?: string; error?: string; hint?: string } | null>(null);

  const handleSync = async () => {
    if (!appleId || !password) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/icloud/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appleId, password }),
      });
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ error: "Verbindungsfehler" });
    } finally {
      setLoading(false);
      setPassword(""); // Passwort nach Verwendung löschen
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">iCloud Sync</h1>
        <p className="text-slate-500 mt-1">
          Synchronisiere deine Notability-Notizen direkt aus iCloud Drive.
        </p>
      </div>

      {/* Infokarte */}
      <div className="card bg-blue-50 border-blue-100 mb-6">
        <div className="flex gap-3">
          <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-1">Wie funktioniert der iCloud Sync?</p>
            <ol className="space-y-1 list-decimal list-inside text-blue-700">
              <li>Aktiviere in Notability unter Einstellungen → Backup → iCloud Drive die automatische Sicherung</li>
              <li>Gib deine Apple ID und dein Passwort ein (werden nicht gespeichert)</li>
              <li>Die App lädt alle .note-Dateien aus deinem iCloud Drive herunter und extrahiert den Text</li>
            </ol>
            <p className="mt-2 text-blue-600">
              ⚠️ Der Python-Sync-Service muss lokal laufen. Starte ihn mit:{" "}
              <code className="bg-blue-100 px-1 rounded">cd python && python main.py</code>
            </p>
          </div>
        </div>
      </div>

      {/* Sync-Formular */}
      <div className="card">
        <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Cloud className="w-4 h-4 text-primary-500" />
          iCloud Anmeldung
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Apple ID (E-Mail)</label>
            <input
              type="email"
              className="input"
              placeholder="name@icloud.com"
              value={appleId}
              onChange={(e) => setAppleId(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Passwort</label>
            <input
              type="password"
              className="input"
              placeholder="Apple ID Passwort"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <p className="text-xs text-slate-400 mt-1">
              Dein Passwort wird nur für diese Anfrage verwendet und nicht gespeichert.
            </p>
          </div>
          <button
            onClick={handleSync}
            disabled={loading || !appleId || !password}
            className="btn-primary w-full justify-center"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Synchronisiere...
              </>
            ) : (
              <>
                <Cloud className="w-4 h-4" />
                Mit iCloud synchronisieren
              </>
            )}
          </button>
        </div>
      </div>

      {/* Ergebnis */}
      {result && (
        <div className={`card mt-4 ${result.success ? "bg-green-50 border-green-100" : "bg-red-50 border-red-100"}`}>
          <div className="flex gap-3">
            {result.success ? (
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            )}
            <div>
              <p className={`font-medium ${result.success ? "text-green-800" : "text-red-800"}`}>
                {result.message ?? result.error}
              </p>
              {result.hint && (
                <p className="text-sm text-red-600 mt-1 font-mono">{result.hint}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Alternative: Manueller Upload */}
      <div className="card mt-6">
        <h2 className="font-semibold text-slate-900 mb-2">Alternative: Datei hochladen</h2>
        <p className="text-sm text-slate-500 mb-4">
          Exportiere deine Notizen manuell aus Notability als <strong>.note</strong>-Datei (Datei teilen → Notability-Format)
          oder als <strong>.txt</strong>-Datei und lade sie direkt hoch.
        </p>
        <a href="/notes" className="btn-secondary">Zu den Notizen →</a>
      </div>
    </div>
  );
}

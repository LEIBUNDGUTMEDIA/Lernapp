# Lernapp

KI-gestützte Prüfungsvorbereitung für eigene Notizen. Die App liest Notability-Notizen (Upload oder iCloud-Sync) ein und erstellt daraus mit Claude Zusammenfassungen, Karteikarten und Quizfragen. Karteikarten werden per Spaced Repetition (SM-2) wiederholt, ein Lernplan zeigt den Fortschritt.

> **Hinweis:** Die App ist für den **lokalen Einzelbetrieb** gebaut. Die API-Routen haben keine Authentifizierung. Nicht öffentlich im Internet betreiben.

## Funktionen

- **Notizen:** Upload von `.note`, `.txt` und `.md` oder Sync aus iCloud Drive (Notability-Backups)
- **KI-Zusammenfassungen:** strukturierte Zusammenfassung pro Notiz
- **Karteikarten:** automatisch generiert, Wiederholung nach SM-2
- **Quiz:** Multiple-Choice-Fragen mit Auswertung
- **Lernplan & Statistik:** Lernsessions und fällige Karten im Überblick

## Tech-Stack

| Bereich | Technologie |
|---|---|
| Frontend & API | Next.js 14 (App Router), React 18, Tailwind CSS |
| Datenbank | SQLite via Prisma |
| KI | Anthropic Claude API (`@anthropic-ai/sdk`) |
| iCloud-Sync | Python, FastAPI, `pyicloud` (optional) |

## Voraussetzungen

- Node.js 20+
- Python 3.11+ (nur für den iCloud-Sync und das Parsen von `.note`-Dateien)
- Ein [Anthropic API Key](https://console.anthropic.com/)

## Schnellstart

```bash
git clone https://github.com/leibundgutmedia/lernapp.git
cd lernapp
cp .env.example .env        # ANTHROPIC_API_KEY eintragen
./start-dev.sh
```

`start-dev.sh` installiert die Abhängigkeiten, richtet die Datenbank ein, startet den Python-Service auf Port 8000 und die App auf <http://localhost:3000>.

### Manuell

```bash
npm install
npx prisma generate
npx prisma db push
npm run dev

# optional, in einem zweiten Terminal:
cd python && pip install -r requirements.txt && python3 main.py
```

### Docker

```bash
export ANTHROPIC_API_KEY=sk-ant-...
docker compose up --build
```

Die Datenbank liegt im Volume `lernapp-data`, die iCloud-Session-Cookies im Volume `icloud-cookies`.

## Konfiguration

| Variable | Beschreibung | Standard |
|---|---|---|
| `DATABASE_URL` | Pfad zur SQLite-Datenbank | `file:./dev.db` |
| `ANTHROPIC_API_KEY` | API Key für Claude | – |
| `ICLOUD_SYNC_URL` | URL des Python-Services | `http://localhost:8000` |

## Projektstruktur

```
src/app/            Seiten (notes, flashcards, quiz, study-plan, icloud) und API-Routen
src/lib/            Anthropic-Client, Prisma-Client, SM-2-Algorithmus
prisma/             Datenbankschema
python/             FastAPI-Service für iCloud-Sync und .note-Parsing
```

## Datenschutz & Sicherheit

- Notizen, Karteikarten und Lernstand bleiben in der lokalen SQLite-Datenbank. Sie gehören nicht ins Repository (`*.db` steht in `.gitignore`).
- Für Zusammenfassungen, Karteikarten und Quizfragen wird der Notiztext an die Anthropic API geschickt.
- Das Apple-ID-Passwort wird nur für den Login an den Python-Service weitergegeben und nicht gespeichert. Gespeichert werden die Apple-ID und die Session-Cookies von `pyicloud`.
- Der iCloud-Zugriff läuft über die inoffizielle Bibliothek `pyicloud`. Sie kann jederzeit aufhören zu funktionieren und deckt sich womöglich nicht mit den Nutzungsbedingungen von Apple. Nutzung auf eigenes Risiko.
- Lade nur Inhalte hoch, die du verwenden darfst. Für Unterlagen Dritter (z.B. Folien von Dozierenden) gelten deren Urheberrechte.

## Lizenz

[MIT](LICENSE) © 2026 Leibundgut Media

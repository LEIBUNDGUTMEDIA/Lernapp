#!/bin/bash
set -e

echo "=== Lernapp – Entwicklungsserver starten ==="
echo ""

# Prüfe ob .env vorhanden und ANTHROPIC_API_KEY gesetzt ist
if [ -z "$ANTHROPIC_API_KEY" ] && ! grep -q "ANTHROPIC_API_KEY=sk-" .env 2>/dev/null; then
  echo "⚠️  ANTHROPIC_API_KEY fehlt in .env"
  echo "   Trage deinen Anthropic API Key in die .env-Datei ein."
  echo ""
fi

# Node.js-Abhängigkeiten installieren
if [ ! -d "node_modules" ]; then
  echo "📦 Installiere Node.js-Abhängigkeiten..."
  npm install
fi

# Prisma-Setup
echo "🗄️  Initialisiere Datenbank..."
npx prisma generate
npx prisma db push

# Python-Service im Hintergrund starten (optional)
if command -v python3 &> /dev/null; then
  echo "🐍 Starte Python iCloud-Sync-Service auf Port 8000..."
  cd python
  pip install -r requirements.txt -q
  python3 main.py &
  PYTHON_PID=$!
  cd ..
  echo "   Python-Service gestartet (PID: $PYTHON_PID)"
fi

echo ""
echo "🚀 Starte Next.js auf http://localhost:3000 ..."
npm run dev

"""
Lernapp – iCloud Sync Service
Verbindet sich mit iCloud Drive, lädt Notability-Backups herunter
und extrahiert den Textinhalt aus .note-Dateien.
"""

import os
import io
import json
import zipfile
import plistlib
import tempfile
import logging
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Lernapp iCloud Sync", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://lernapp:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class ICloudCredentials(BaseModel):
    apple_id: str
    password: str
    cookie_dir: str = "/tmp/icloud_cookies"


class NoteResult(BaseModel):
    title: str
    subject: str
    content: str
    file_path: str


class SyncResult(BaseModel):
    success: bool
    message: str
    notes: list[NoteResult] = []
    requires_2fa: bool = False


# ---------------------------------------------------------------------------
# Notability .note Parser
# ---------------------------------------------------------------------------

def parse_note_file(note_bytes: bytes, filename: str) -> Optional[NoteResult]:
    """
    Notability .note-Dateien sind ZIP-Archive mit einer Session.plist.
    Diese Funktion extrahiert den Textinhalt daraus.
    """
    try:
        with zipfile.ZipFile(io.BytesIO(note_bytes)) as zf:
            file_list = zf.namelist()
            logger.info(f"ZIP-Inhalt von {filename}: {file_list}")

            # Session.plist enthält die Notiz-Daten
            plist_candidates = [f for f in file_list if f.endswith(".plist")]
            if not plist_candidates:
                logger.warning(f"Keine .plist-Datei in {filename} gefunden")
                return None

            plist_file = "Session.plist" if "Session.plist" in plist_candidates else plist_candidates[0]
            plist_data = zf.read(plist_file)

            # Binary plist parsen
            plist = plistlib.loads(plist_data)

            # Textinhalt extrahieren (Notability-Struktur)
            content = extract_text_from_plist(plist)

            # Titel aus Dateiname (ohne .note)
            title = Path(filename).stem

            return NoteResult(
                title=title,
                subject="Allgemein",
                content=content,
                file_path=filename,
            )
    except zipfile.BadZipFile:
        logger.error(f"{filename} ist kein gültiges ZIP/Note-Archiv")
        return None
    except Exception as e:
        logger.error(f"Fehler beim Parsen von {filename}: {e}")
        return None


def extract_text_from_plist(plist: dict) -> str:
    """
    Extrahiert lesbaren Text aus der Notability plist-Struktur.
    Die Struktur variiert je nach Notability-Version.
    """
    text_parts = []

    def extract_recursive(obj, depth=0):
        if depth > 10:
            return
        if isinstance(obj, str) and len(obj) > 2:
            text_parts.append(obj)
        elif isinstance(obj, dict):
            # Bekannte Notability-Felder
            for key in ["$objects", "NSString", "NS.string", "text", "content",
                        "RTFData", "attributedString", "paragraphs"]:
                if key in obj:
                    extract_recursive(obj[key], depth + 1)
            # Alle anderen String-Werte
            for k, v in obj.items():
                if isinstance(v, (str, list, dict)):
                    extract_recursive(v, depth + 1)
        elif isinstance(obj, list):
            for item in obj[:50]:  # Limit
                extract_recursive(item, depth + 1)
        elif isinstance(obj, bytes):
            try:
                inner = plistlib.loads(obj)
                extract_recursive(inner, depth + 1)
            except Exception:
                try:
                    text_parts.append(obj.decode("utf-8", errors="ignore"))
                except Exception:
                    pass

    extract_recursive(plist)

    # Duplikate entfernen und leere Zeilen filtern
    seen = set()
    unique = []
    for t in text_parts:
        clean = t.strip()
        if clean and clean not in seen and len(clean) > 3:
            seen.add(clean)
            unique.append(clean)

    return "\n\n".join(unique) if unique else "(Kein Textinhalt gefunden)"


# ---------------------------------------------------------------------------
# iCloud Sync
# ---------------------------------------------------------------------------

def sync_notability_icloud(apple_id: str, password: str, cookie_dir: str) -> SyncResult:
    """
    Verbindet sich mit iCloud und lädt Notability-Backup-Dateien herunter.
    """
    try:
        from pyicloud import PyiCloudService
    except ImportError:
        return SyncResult(
            success=False,
            message="pyicloud ist nicht installiert. Bitte 'pip install pyicloud' ausführen.",
        )

    try:
        os.makedirs(cookie_dir, exist_ok=True)
        api = PyiCloudService(apple_id, password, cookie_directory=cookie_dir)

        if api.requires_2fa:
            return SyncResult(
                success=False,
                message="Zwei-Faktor-Authentifizierung erforderlich. Bitte den Code eingeben.",
                requires_2fa=True,
            )

        if api.requires_2sa:
            return SyncResult(
                success=False,
                message="Zwei-Schritt-Verifizierung erforderlich.",
                requires_2fa=True,
            )

        # iCloud Drive durchsuchen
        drive = api.drive
        notes = []

        def search_for_notes(folder, path=""):
            try:
                for item_name in folder.dir():
                    item = folder[item_name]
                    item_path = f"{path}/{item_name}"

                    if item_name.endswith(".note"):
                        try:
                            download = item.open(stream=True)
                            note_bytes = download.raw.read()
                            result = parse_note_file(note_bytes, item_name)
                            if result:
                                result.file_path = item_path
                                notes.append(result)
                                logger.info(f"Notiz geladen: {item_name}")
                        except Exception as e:
                            logger.error(f"Fehler beim Download von {item_name}: {e}")
                    elif hasattr(item, "dir"):
                        # Unterordner durchsuchen (Notability-Fächer)
                        search_for_notes(item, item_path)
            except Exception as e:
                logger.error(f"Fehler beim Durchsuchen von {path}: {e}")

        # Notability-Ordner suchen
        try:
            notability_folder = drive["Notability"]
            search_for_notes(notability_folder, "/Notability")
        except KeyError:
            # Gesamtes iCloud Drive durchsuchen
            search_for_notes(drive, "")

        return SyncResult(
            success=True,
            message=f"{len(notes)} Notiz(en) erfolgreich synchronisiert.",
            notes=notes,
        )

    except Exception as e:
        logger.error(f"iCloud-Fehler: {e}")
        return SyncResult(
            success=False,
            message=f"iCloud-Verbindungsfehler: {str(e)}",
        )


# ---------------------------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health():
    return {"status": "ok", "service": "icloud-sync"}


@app.post("/sync", response_model=SyncResult)
async def sync_notes(credentials: ICloudCredentials, background_tasks: BackgroundTasks):
    """Synchronisiert Notability-Notizen von iCloud."""
    result = sync_notability_icloud(
        credentials.apple_id,
        credentials.password,
        credentials.cookie_dir,
    )
    return result


@app.post("/verify-2fa")
async def verify_2fa(apple_id: str, code: str, cookie_dir: str = "/tmp/icloud_cookies"):
    """Bestätigt den 2FA-Code."""
    try:
        from pyicloud import PyiCloudService
        api = PyiCloudService(apple_id, cookie_directory=cookie_dir)
        result = api.validate_2fa_code(code)
        if result:
            return {"success": True, "message": "2FA erfolgreich bestätigt."}
        else:
            return {"success": False, "message": "Ungültiger 2FA-Code."}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/parse-upload")
async def parse_uploaded_note(filename: str, content: bytes):
    """Parst eine hochgeladene .note-Datei."""
    result = parse_note_file(content, filename)
    if not result:
        raise HTTPException(status_code=422, detail="Datei konnte nicht geparst werden.")
    return result


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)

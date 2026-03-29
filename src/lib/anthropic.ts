import Anthropic from "@anthropic-ai/sdk";

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export const MODEL = "claude-sonnet-4-6";

// ---------------------------------------------------------------------------
// Flashcard Generation
// ---------------------------------------------------------------------------

export interface GeneratedFlashcard {
  question: string;
  answer: string;
}

export async function generateFlashcards(
  noteContent: string,
  noteTitle: string,
  count = 10
): Promise<GeneratedFlashcard[]> {
  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `Du bist ein Lernassistent. Erstelle ${count} Lernkarteikarten (Flashcards) basierend auf folgendem Lernstoff.

Titel: ${noteTitle}

Inhalt:
${noteContent.slice(0, 8000)}

Antworte NUR mit einem JSON-Array im folgenden Format, ohne weitere Erklärungen:
[
  {"question": "Frage 1?", "answer": "Antwort 1"},
  {"question": "Frage 2?", "answer": "Antwort 2"}
]

Regeln:
- Fragen sollen das Verständnis testen, nicht nur Fakten abfragen
- Antworten sollen präzise aber vollständig sein
- Decke die wichtigsten Konzepte ab
- Schreibe auf Deutsch`,
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error("Konnte keine Flashcards generieren");
  return JSON.parse(jsonMatch[0]);
}

// ---------------------------------------------------------------------------
// Quiz Generation
// ---------------------------------------------------------------------------

export interface GeneratedQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export async function generateQuiz(
  noteContent: string,
  noteTitle: string,
  count = 5
): Promise<GeneratedQuizQuestion[]> {
  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: `Du bist ein Lernassistent. Erstelle ${count} Multiple-Choice-Fragen basierend auf folgendem Lernstoff.

Titel: ${noteTitle}

Inhalt:
${noteContent.slice(0, 8000)}

Antworte NUR mit einem JSON-Array im folgenden Format:
[
  {
    "question": "Frage?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "Erklärung warum A korrekt ist"
  }
]

Regeln:
- Genau 4 Antwortmöglichkeiten pro Frage
- correctIndex ist der 0-basierte Index der richtigen Antwort
- Falsche Antworten sollen plausibel aber klar falsch sein
- Schreibe auf Deutsch`,
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error("Konnte kein Quiz generieren");
  return JSON.parse(jsonMatch[0]);
}

// ---------------------------------------------------------------------------
// Summary Generation
// ---------------------------------------------------------------------------

export interface GeneratedSummary {
  content: string;
  keyPoints: string[];
}

export async function generateSummary(
  noteContent: string,
  noteTitle: string
): Promise<GeneratedSummary> {
  const message = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `Du bist ein Lernassistent. Erstelle eine kompakte Zusammenfassung und extrahiere die wichtigsten Punkte aus folgendem Lernstoff.

Titel: ${noteTitle}

Inhalt:
${noteContent.slice(0, 8000)}

Antworte NUR mit einem JSON-Objekt im folgenden Format:
{
  "content": "Kompakte Zusammenfassung als Markdown (max. 300 Wörter)",
  "keyPoints": ["Kernpunkt 1", "Kernpunkt 2", "Kernpunkt 3", ...]
}

Regeln:
- Zusammenfassung in Markdown-Format
- 5-10 Kernpunkte als kurze, prägnante Aussagen
- Schreibe auf Deutsch`,
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Konnte keine Zusammenfassung generieren");
  return JSON.parse(jsonMatch[0]);
}

/**
 * SM-2 Spaced Repetition Algorithm
 * https://www.supermemo.com/en/archives1990-2015/english/ol/sm2
 *
 * Quality ratings:
 * 0 - complete blackout
 * 1 - incorrect response; the correct one remembered
 * 2 - incorrect response; but upon seeing the correct answer it seemed easy
 * 3 - correct response with serious difficulty
 * 4 - correct response after a hesitation
 * 5 - perfect response
 */

export interface SM2State {
  easeFactor: number;   // EF >= 1.3
  interval: number;     // days
  repetitions: number;
  nextReview: Date;
}

export function calculateNextReview(
  state: SM2State,
  quality: number // 0–5
): SM2State {
  let { easeFactor, interval, repetitions } = state;

  if (quality >= 3) {
    // Correct response
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  } else {
    // Incorrect response – reset
    repetitions = 0;
    interval = 1;
  }

  // Update ease factor
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;

  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + interval);

  return { easeFactor, interval, repetitions, nextReview };
}

export function isDue(nextReview: Date): boolean {
  return new Date() >= new Date(nextReview);
}

export function daysUntilReview(nextReview: Date): number {
  const diff = new Date(nextReview).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export function qualityLabel(quality: number): string {
  const labels = [
    "Komplett vergessen",
    "Fast nichts gewusst",
    "Kaum gewusst",
    "Schwierig",
    "Mit Zögern",
    "Perfekt",
  ];
  return labels[quality] ?? "Unbekannt";
}

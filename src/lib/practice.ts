// Repeat check: the app says a word, the child repeats it, and we compare what the
// recogniser heard. This is a PRACTICE AID, not a clinical score: recognisers tend
// to "correct" mispronunciations, so wrong attempts are under-detected.

export type Sound = 'r' | 's' | 'l';

export const SOUNDS: { id: Sound; label: string }[] = [
  { id: 'r', label: 'R' },
  { id: 's', label: 'S' },
  { id: 'l', label: 'L' },
];

export const WORDS: Record<Sound, string[]> = {
  r: ['rabbit', 'red', 'rain', 'rose', 'carrot', 'car', 'tree', 'rice', 'road', 'mirror'],
  s: ['sun', 'sock', 'bus', 'snake', 'soap', 'house', 'seven', 'glass', 'sit', 'pencil'],
  l: ['lion', 'leaf', 'lamp', 'ball', 'yellow', 'lemon', 'bell', 'lake', 'apple', 'blue'],
};

export type Result = 'correct' | 'wrong' | 'unsure';

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

/**
 * correct: the target word was heard (alone or inside a short phrase)
 * unsure:  nothing usable was heard
 * wrong:   something else was heard
 * A one-letter slip only counts as correct for words of 6+ letters, because
 * for short words one letter IS the target sound ("red" vs "wed").
 */
export function scoreAttempt(target: string, heard: string): Result {
  const t = normalize(target);
  const h = normalize(heard);
  if (!h) return 'unsure';
  const tokens = h.split(' ');
  if (tokens.includes(t)) return 'correct';
  if (t.length >= 6 && tokens.some((w) => editDistance(w, t) === 1 && w[0] === t[0])) return 'correct';
  return 'wrong';
}

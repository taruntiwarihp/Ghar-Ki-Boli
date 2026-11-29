// Turns a recogniser's timed words into estimated speech seconds per bucket.
// Rules (from the reviewed plan):
// - time comes ONLY from word timestamps; a word with no timing adds no seconds
// - home-language script -> home, Latin letters -> English, everything else -> Unclear
// - "mixed" is a badge (both languages heard), never a separate bucket, so no
//   second is counted twice

export type TimedWord = { text: string; start: number | null; end: number | null };

export type Buckets = { homeSec: number; englishSec: number; unclearSec: number };

export type ClipEstimate = Buckets & { hasBoth: boolean; words: number; homeWords: number };

export type Bucket = 'home' | 'english' | 'unclear';

export function classifyWord(text: string, script: [number, number]): Bucket {
  let home = 0;
  let latin = 0;
  let other = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (cp >= script[0] && cp <= script[1]) home++;
    else if ((cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a)) latin++;
    else if (/\p{L}/u.test(ch)) other++;
    // digits, punctuation, spaces carry no language
  }
  if (home > 0 && latin === 0 && other === 0) return 'home';
  if (latin > 0 && home === 0 && other === 0) return 'english';
  return 'unclear';
}

export function estimateClip(words: TimedWord[], script: [number, number]): ClipEstimate {
  const out: ClipEstimate = { homeSec: 0, englishSec: 0, unclearSec: 0, hasBoth: false, words: 0, homeWords: 0 };
  let sawHome = false;
  let sawEnglish = false;
  for (const w of words) {
    if (w.start == null || w.end == null) continue;
    const dur = Math.max(0, Math.min(w.end - w.start, 3)); // cap: one word is never > 3 s
    if (dur === 0) continue;
    const b = classifyWord(w.text, script);
    out.words++;
    if (b === 'home') {
      out.homeSec += dur;
      out.homeWords++;
      sawHome = true;
    } else if (b === 'english') {
      out.englishSec += dur;
      sawEnglish = true;
    } else {
      out.unclearSec += dur;
    }
  }
  out.hasBoth = sawHome && sawEnglish;
  out.homeSec = round(out.homeSec);
  out.englishSec = round(out.englishSec);
  out.unclearSec = round(out.unclearSec);
  return out;
}

export function addBuckets(a: Buckets, b: Buckets): Buckets {
  return {
    homeSec: round(a.homeSec + b.homeSec),
    englishSec: round(a.englishSec + b.englishSec),
    unclearSec: round(a.unclearSec + b.unclearSec),
  };
}

export const EMPTY: Buckets = { homeSec: 0, englishSec: 0, unclearSec: 0 };

export function total(b: Buckets): number {
  return b.homeSec + b.englishSec + b.unclearSec;
}

/** Percentages of home / English / Unclear; null when there is no usable speech. */
export function shares(b: Buckets): { home: number; english: number; unclear: number } | null {
  const t = total(b);
  if (t < 1) return null;
  const home = Math.round((b.homeSec / t) * 100);
  const english = Math.round((b.englishSec / t) * 100);
  return { home, english, unclear: Math.max(0, 100 - home - english) };
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

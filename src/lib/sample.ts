// Demo data for the Week view, clearly labelled "Sample data" in the UI and never
// saved into the family's real history. Deterministic so screenshots are stable.

import type { PracticeAttempt, Session } from './store';
import { today } from './store';
import { WORDS, type Sound } from './practice';

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function sampleSessions(): Session[] {
  const r = rand(42);
  const out: Session[] = [];
  // Home-language share slides 26% -> 14%, then recovers to ~30% after nudges.
  const homeShare = [0.26, 0.22, 0.19, 0.17, 0.15, 0.14, 0.16, 0.2, 0.22, 0.25, 0.27, 0.28, 0.3, 0.31];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const share = homeShare[13 - i];
    const n = 1 + Math.floor(r() * 2);
    for (let k = 0; k < n; k++) {
      const captured = 90 + Math.floor(r() * 150);
      const speech = captured * (0.55 + r() * 0.2);
      const unclear = speech * (0.08 + r() * 0.06);
      const home = (speech - unclear) * share;
      out.push({
        id: `s${i}-${k}`,
        date: today(d),
        capturedSec: captured,
        buckets: {
          homeSec: Math.round(home),
          englishSec: Math.round(speech - unclear - home),
          unclearSec: Math.round(unclear),
        },
        hasBoth: true,
      });
    }
    // Talk with Boli: the child's own home-language words, growing over two weeks.
    if (i % 4 !== 2) {
      const w = 4 + Math.round((13 - i) * 1.4 + r() * 5);
      out.push({
        id: `b${i}`,
        date: today(d),
        capturedSec: 20 + w,
        buckets: { homeSec: Math.round(w * 0.45), englishSec: 3, unclearSec: 1 },
        hasBoth: true,
        source: 'boli',
        homeWords: w,
      });
    }
  }
  return out;
}

export function samplePractice(sound: Sound): PracticeAttempt[] {
  const r = rand(7);
  const out: PracticeAttempt[] = [];
  for (let i = 13; i >= 0; i--) {
    if (i % 3 === 1) continue; // some days skipped, like real life
    const d = new Date();
    d.setDate(d.getDate() - i);
    const p = 0.5 + ((13 - i) / 13) * 0.25; // 50% -> 75%
    for (let k = 0; k < 5; k++) {
      const x = r();
      out.push({
        date: today(d),
        sound,
        word: WORDS[sound][k],
        result: x < 0.08 ? 'unsure' : x < 0.08 + p * 0.92 ? 'correct' : 'wrong',
      });
    }
  }
  return out;
}

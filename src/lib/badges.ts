// Sticker badges a child collects by talking with Boli. Computed from saved session
// totals only (no transcripts), so they work offline and never need an account.

import { starDays, streak } from './streak.ts';

type BoliSession = { date: string; buckets: { homeSec: number }; homeWords?: number; source?: string; topic?: string };

export type Badge = { id: string; icon: string; label: string; hint: string; earned: boolean };

export function badges(sessions: BoliSession[], now = new Date()): Badge[] {
  const boli = sessions.filter((s) => s.source === 'boli');
  const words = boli.reduce((n, s) => n + (s.homeWords ?? 0), 0);
  return [
    { id: 'first', icon: '🎈', label: 'First chat', hint: 'Talk with Boli once', earned: boli.length > 0 },
    { id: 'star', icon: '⭐', label: 'Word star', hint: '10 words in one day', earned: starDays(sessions).size > 0 },
    { id: 'story', icon: '📖', label: 'Storyteller', hint: 'Make a story with Boli', earned: boli.some((s) => s.topic === 'story') },
    { id: 'streak3', icon: '🔥', label: '3-day streak', hint: 'Stars 3 days in a row', earned: streak(sessions, now) >= 3 },
    { id: 'words50', icon: '🏆', label: '50 words', hint: '50 words with Boli', earned: words >= 50 },
  ];
}

/** Badges earned in `after` that were not earned in `before`. */
export function newBadges(before: Badge[], after: Badge[]): Badge[] {
  const had = new Set(before.filter((b) => b.earned).map((b) => b.id));
  return after.filter((b) => b.earned && !had.has(b.id));
}

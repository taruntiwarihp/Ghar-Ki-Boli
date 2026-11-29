// Stars and streaks. A day earns a star when the child said at least STAR_WORDS
// home-language words with Boli that day, or STAR_SEC seconds of home language
// were recognised in Listen. Words are what a child can understand and count.

export const STAR_WORDS = 10;
export const STAR_SEC = 15;

type Daily = { date: string; buckets: { homeSec: number }; homeWords?: number };

function key(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dayTotals(sessions: Daily[], date: string) {
  let words = 0;
  let sec = 0;
  for (const s of sessions) {
    if (s.date !== date) continue;
    words += s.homeWords ?? 0;
    sec += s.buckets.homeSec;
  }
  return { words, sec };
}

export function starDays(sessions: Daily[]): Set<string> {
  const dates = new Set(sessions.map((s) => s.date));
  return new Set(
    [...dates].filter((d) => {
      const t = dayTotals(sessions, d);
      return t.words >= STAR_WORDS || t.sec >= STAR_SEC;
    }),
  );
}

/** Consecutive starred days ending today (or yesterday, so the streak isn't "lost" before today's chat). */
export function streak(sessions: Daily[], now = new Date()): number {
  const stars = starDays(sessions);
  const d = new Date(now);
  if (!stars.has(key(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (stars.has(key(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Last 7 days, oldest first: { label, star }. */
export function weekStars(sessions: Daily[], now = new Date()) {
  const stars = starDays(sessions);
  const out: { date: string; label: string; star: boolean }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    out.push({ date: key(d), label: d.toLocaleDateString('en-IN', { weekday: 'narrow' }), star: stars.has(key(d)) });
  }
  return out;
}

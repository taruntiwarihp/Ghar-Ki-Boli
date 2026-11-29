// Stars and streaks. A day earns a star when at least STAR_SEC seconds of
// home-language speech were recognised that day (Listen or Talk with Boli).

export const STAR_SEC = 15;

type Daily = { date: string; buckets: { homeSec: number } };

function key(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function starDays(sessions: Daily[]): Set<string> {
  const per = new Map<string, number>();
  for (const s of sessions) per.set(s.date, (per.get(s.date) ?? 0) + s.buckets.homeSec);
  return new Set([...per].filter(([, sec]) => sec >= STAR_SEC).map(([d]) => d));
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

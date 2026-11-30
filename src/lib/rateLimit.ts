// Per-IP request limit for the API routes, so a public link can't drain the Sarvam key.
// In memory: each server instance counts on its own, which is enough to stop casual abuse.
// Budget: a 6-turn Boli chat is ~20 calls and a 10-minute Listen is ~50, so 150 per
// 10 minutes leaves real use untouched.

export const WINDOW_MS = 10 * 60 * 1000;
export const MAX_HITS = 150;

export function createLimiter(max = MAX_HITS, windowMs = WINDOW_MS) {
  const hits = new Map<string, number[]>();
  /** Records a request; returns false when this key is over the limit. */
  return function allow(key: string, now = Date.now()): boolean {
    if (hits.size > 10_000) hits.clear(); // never grow without bound
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}

const allow = createLimiter();

function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0].trim() : req.headers.get('x-real-ip')) || 'local';
}

/** Returns a 429 response when the caller is over the limit, otherwise null. */
export function limit(req: Request): Response | null {
  if (allow(clientIp(req))) return null;
  return Response.json(
    { error: 'Too many requests. Please wait a few minutes and try again.' },
    { status: 429, headers: { 'Retry-After': String(WINDOW_MS / 1000) } },
  );
}

// POST /api/speak  { text, languageCode }  -> audio/mpeg
import { textToSpeech, SarvamError } from '@/lib/sarvam';
import { ttsCode } from '@/lib/langs';
import { limit } from '@/lib/rateLimit';

export const runtime = 'nodejs';

// The app only speaks short lines (Boli < 16 words, answers < 25, the Listen summary),
// so a long text here is someone using the key as a free voice service.
const MAX_CHARS = 600;

export async function POST(req: Request) {
  const limited = limit(req);
  if (limited) return limited;
  let body: { text?: unknown; languageCode?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Expected JSON' }, { status: 400 });
  }
  const text = String(body.text ?? '').trim().slice(0, MAX_CHARS);
  if (!text) return Response.json({ error: 'Empty text' }, { status: 400 });
  try {
    const audio = await textToSpeech(text, ttsCode(typeof body.languageCode === 'string' ? body.languageCode : null));
    return new Response(new Uint8Array(audio), {
      headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    const status = e instanceof SarvamError ? e.status : 500;
    return Response.json({ error: e instanceof Error ? e.message : 'Failed' }, { status });
  }
}

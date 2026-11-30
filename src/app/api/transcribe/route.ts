// POST /api/transcribe  (multipart: audio, purpose, home)
//   purpose=listen   -> codemix + word timestamps -> per-bucket seconds ONLY (no transcript returned)
//   purpose=ask      -> transcribe, auto language -> { transcript, languageCode }
//   purpose=practice -> verbatim, en-IN           -> { transcript }
// Audio is forwarded to Sarvam and not stored or logged here.

import { speechToText, SarvamError } from '@/lib/sarvam';
import { estimateClip } from '@/lib/classify';
import { homeLang } from '@/lib/langs';
import { limit } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const MAX_BYTES = 2 * 1024 * 1024; // ~25 s of opus is far below this

function ext(type: string): string {
  if (type.includes('webm')) return 'webm';
  if (type.includes('ogg')) return 'ogg';
  if (type.includes('mp4') || type.includes('m4a') || type.includes('aac')) return 'm4a';
  if (type.includes('wav')) return 'wav';
  if (type.includes('mpeg') || type.includes('mp3')) return 'mp3';
  return 'webm';
}

export async function POST(req: Request) {
  const limited = limit(req);
  if (limited) return limited;
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: 'Expected multipart form data' }, { status: 400 });
  }
  const audio = form.get('audio');
  const purpose = String(form.get('purpose') ?? 'listen');
  if (!(audio instanceof Blob) || audio.size === 0) {
    return Response.json({ error: 'No audio' }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) {
    return Response.json({ error: 'Clip too long (max 25 seconds)' }, { status: 413 });
  }
  const type = audio.type || 'audio/webm';
  const filename = `clip.${ext(type)}`;

  try {
    if (purpose === 'listen') {
      const lang = homeLang(String(form.get('home') ?? 'tamil'));
      const r = await speechToText(audio, filename, { mode: 'codemix', languageCode: 'unknown', words: true });
      const est = estimateClip(r.words, lang.script);
      return Response.json(est);
    }
    if (purpose === 'chat') {
      // Talk with Boli: the child's reply. Needs the words (for Boli) AND the estimate (for stars).
      const lang = homeLang(String(form.get('home') ?? 'tamil'));
      const r = await speechToText(audio, filename, { mode: 'codemix', languageCode: 'unknown', words: true });
      return Response.json({ transcript: r.transcript, ...estimateClip(r.words, lang.script) });
    }
    if (purpose === 'ask') {
      const r = await speechToText(audio, filename, { mode: 'transcribe', languageCode: 'unknown', words: false });
      return Response.json({ transcript: r.transcript, languageCode: r.languageCode });
    }
    if (purpose === 'practice') {
      const r = await speechToText(audio, filename, { mode: 'verbatim', languageCode: 'en-IN', words: false });
      return Response.json({ transcript: r.transcript });
    }
    return Response.json({ error: 'Unknown purpose' }, { status: 400 });
  } catch (e) {
    const status = e instanceof SarvamError ? e.status : 500;
    const message = e instanceof Error ? e.message : 'Transcription failed';
    return Response.json({ error: message }, { status: status >= 400 && status < 600 ? status : 500 });
  }
}

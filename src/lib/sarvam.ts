// Server-only Sarvam AI calls. The key never reaches the browser.
// Docs: https://docs.sarvam.ai (speech-to-text saaras:v4, text-to-speech bulbul:v3,
// chat sarvam-105b-conversations).

const BASE = 'https://api.sarvam.ai';

export class SarvamError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function key(): string {
  const k = process.env.SARVAM_API_KEY;
  if (!k) throw new SarvamError('SARVAM_API_KEY is not set on the server', 500);
  return k;
}

async function fail(res: Response): Promise<never> {
  let msg = `Sarvam error ${res.status}`;
  try {
    const body = await res.json();
    if (body?.error?.message) msg = String(body.error.message);
  } catch {
    /* body was not JSON */
  }
  throw new SarvamError(msg, res.status);
}

export type SttWord = { text: string; start: number | null; end: number | null };

export type SttResult = {
  transcript: string;
  languageCode: string | null;
  words: SttWord[];
};

export async function speechToText(
  audio: Blob,
  filename: string,
  opts: { mode: 'codemix' | 'transcribe' | 'verbatim'; languageCode: string; words: boolean },
): Promise<SttResult> {
  // Phones send "audio/webm;codecs=opus"; Sarvam accepts only the bare type ("audio/webm").
  const bareType = (audio.type || 'audio/webm').split(';')[0].trim();
  const file = new Blob([await audio.arrayBuffer()], { type: bareType });
  const form = new FormData();
  form.append('file', file, filename);
  form.append('model', 'saaras:v4');
  form.append('mode', opts.mode);
  form.append('language_code', opts.languageCode);
  if (opts.words) form.append('timestamp_granularity', 'word');

  const res = await fetch(`${BASE}/speech-to-text`, {
    method: 'POST',
    headers: { 'api-subscription-key': key() },
    body: form,
  });
  if (!res.ok) await fail(res);
  const body = await res.json();
  return {
    transcript: String(body.transcript ?? ''),
    languageCode: body.language_code ?? null,
    words: Array.isArray(body.words)
      ? body.words.map((w: { text?: unknown; start?: unknown; end?: unknown }) => ({
          text: String(w.text ?? ''),
          start: typeof w.start === 'number' ? w.start : null,
          end: typeof w.end === 'number' ? w.end : null,
        }))
      : [],
  };
}

export async function textToSpeech(text: string, languageCode: string): Promise<Buffer> {
  const res = await fetch(`${BASE}/text-to-speech`, {
    method: 'POST',
    headers: { 'api-subscription-key': key(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: text.slice(0, 2500),
      language_code: languageCode,
      model: 'bulbul:v3',
      speaker: 'priya',
      pace: 0.95,
      output_audio_codec: 'mp3',
    }),
  });
  if (!res.ok) await fail(res);
  const body = await res.json();
  const parts: string[] = Array.isArray(body.audios) ? body.audios : [];
  if (!parts.length) throw new SarvamError('No audio returned', 502);
  return Buffer.concat(parts.map((p) => Buffer.from(p, 'base64')));
}

export async function chat(system: string, user: string): Promise<string> {
  const k = key();
  const res = await fetch(`${BASE}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${k}`,
      'api-subscription-key': k,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'sarvam-105b-conversations',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature: 0.3,
      reasoning_effort: null,
      max_tokens: 400,
    }),
  });
  if (!res.ok) await fail(res);
  const body = await res.json();
  const content = body?.choices?.[0]?.message?.content;
  return typeof content === 'string' ? content.trim() : '';
}

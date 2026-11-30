// Client helpers that talk to our own API routes.

import { ttsCode } from './langs';

let current: HTMLAudioElement | null = null;
// Resolves the speak() promise that is playing now. Pausing an <audio> never fires
// "ended", so without this a stopped speak() would hang forever (and Boli with it).
let finish: (() => void) | null = null;
// Bumped on every stop, so a voice request still downloading doesn't play after a stop.
let generation = 0;

export function stopSpeaking() {
  generation++;
  current?.pause();
  current = null;
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  const f = finish;
  finish = null;
  f?.();
}

/** Speak text with Sarvam's voice; fall back to the phone's own voice if that fails. */
export async function speak(text: string, languageCode: string): Promise<void> {
  stopSpeaking();
  const mine = generation;
  const code = ttsCode(languageCode);
  try {
    const res = await fetch('/api/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, languageCode: code }),
    });
    if (!res.ok) throw new Error('tts');
    const blob = await res.blob();
    if (mine !== generation) return; // stopped while downloading
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    current = audio;
    await new Promise<void>((resolve) => {
      const done = () => {
        if (finish === done) finish = null;
        URL.revokeObjectURL(url);
        resolve();
      };
      finish = done;
      audio.onended = done;
      audio.onerror = done;
      audio.play().catch(done);
    });
  } catch {
    if (mine !== generation || typeof speechSynthesis === 'undefined') return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = code;
    await new Promise<void>((resolve) => {
      const done = () => {
        if (finish === done) finish = null;
        resolve();
      };
      finish = done;
      u.onend = done;
      u.onerror = done;
      speechSynthesis.speak(u);
    });
  }
}

export async function transcribe(
  blob: Blob,
  purpose: 'listen' | 'ask' | 'practice' | 'chat',
  home?: string,
): Promise<Record<string, unknown>> {
  const form = new FormData();
  form.append('audio', blob, 'clip');
  form.append('purpose', purpose);
  if (home) form.append('home', home);
  const res = await fetch('/api/transcribe', { method: 'POST', body: form });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(String(body.error ?? `Error ${res.status}`));
  return body;
}

export function fmtDuration(sec: number): string {
  const s = Math.round(sec);
  if (s < 60) return `${s} sec`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} min ${r} sec` : `${m} min`;
}

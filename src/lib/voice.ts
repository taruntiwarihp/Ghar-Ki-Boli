// Client helpers that talk to our own API routes.

import { ttsCode } from './langs';

let current: HTMLAudioElement | null = null;

export function stopSpeaking() {
  current?.pause();
  current = null;
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

/** Speak text with Sarvam's voice; fall back to the phone's own voice if that fails. */
export async function speak(text: string, languageCode: string): Promise<void> {
  stopSpeaking();
  const code = ttsCode(languageCode);
  try {
    const res = await fetch('/api/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, languageCode: code }),
    });
    if (!res.ok) throw new Error('tts');
    const url = URL.createObjectURL(await res.blob());
    const audio = new Audio(url);
    current = audio;
    await new Promise<void>((resolve) => {
      audio.onended = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      audio.onerror = () => resolve();
      audio.play().catch(() => resolve());
    });
  } catch {
    if (typeof speechSynthesis === 'undefined') return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = code;
    await new Promise<void>((resolve) => {
      u.onend = () => resolve();
      u.onerror = () => resolve();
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

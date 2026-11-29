'use client';

import { useRef, useState } from 'react';
import { buildFacts } from '@/lib/facts';
import { codeName, homeLang } from '@/lib/langs';
import { closeMic, openMic, recordClip } from '@/lib/recorder';
import type { PracticeAttempt, Profile, Session } from '@/lib/store';
import { speak, stopSpeaking, transcribe } from '@/lib/voice';
import { Icon } from './Icon';

type Turn = { q: string; qLang: string; a?: string; error?: string };

export function Ask({
  profile,
  sessions,
  practice,
  isSample,
}: {
  profile: Profile;
  sessions: Session[];
  practice: PracticeAttempt[];
  isSample: boolean;
}) {
  const lang = homeLang(profile.homeLanguage);
  const child = profile.childName || 'my child';
  const [state, setState] = useState<'idle' | 'listening' | 'thinking'>('idle');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [misses, setMisses] = useState(0);
  const [note, setNote] = useState('');
  const stopRef = useRef<() => void>(() => {});

  const suggestions: { text: string; code: string }[] = [
    { text: `How much ${lang.name} did we speak this week?`, code: 'en-IN' },
    { text: `Is ${child} meeting the ${lang.name} goal?`, code: 'en-IN' },
    { text: 'इस हफ़्ते घर की भाषा कितनी बोली गई?', code: 'hi-IN' },
    { text: `How is the ${profile.sound.toUpperCase()} practice going?`, code: 'en-IN' },
  ];

  async function answer(q: string, qLang: string) {
    setState('thinking');
    setTurns((t) => [{ q, qLang }, ...t].slice(0, 6));
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, languageCode: qLang, facts: buildFacts(profile, sessions, practice, isSample) }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'Failed');
      setTurns((t) => [{ q, qLang, a: body.answer }, ...t.slice(1)]);
      setState('idle');
      await speak(body.answer, qLang);
    } catch (e) {
      setTurns((t) => [{ q, qLang, error: e instanceof Error ? e.message : 'Failed' }, ...t.slice(1)]);
      setState('idle');
    }
  }

  async function listen() {
    if (state === 'listening') {
      stopRef.current();
      return;
    }
    stopSpeaking();
    setNote('');
    let stream: MediaStream;
    try {
      stream = await openMic();
    } catch {
      setNote('Microphone permission is needed.');
      return;
    }
    setState('listening');
    const clip = recordClip(stream, 10);
    stopRef.current = clip.stop;
    let rec: { blob: Blob };
    try {
      rec = await clip.done;
    } finally {
      closeMic(stream);
    }
    setState('thinking');
    try {
      const r = await transcribe(rec.blob, 'ask');
      const q = String(r.transcript ?? '').trim();
      if (q.length < 3) {
        const n = misses + 1;
        setMisses(n);
        setNote(n >= 2 ? 'Still not clear — tap one of the questions below.' : "Sorry, I didn't catch that. Try again, a little closer to the phone.");
        setState('idle');
        return;
      }
      setMisses(0);
      await answer(q, String(r.languageCode ?? 'en-IN'));
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Something went wrong');
      setState('idle');
    }
  }

  return (
    <div className="screen">
      {isSample && <div className="sample-banner">Answers use sample data</div>}
      <div className="hero">
        <h1>Ask anything</h1>
        <p className="lead">In Tamil, Hindi, English or any Indian language.</p>
        <button className={state === 'listening' ? 'mic on' : 'mic'} onClick={listen} disabled={state === 'thinking'} aria-label="Ask">
          <Icon name={state === 'listening' ? 'stop' : 'mic'} size={56} />
        </button>
        <div className="mic-label">
          {state === 'listening' ? 'Listening… tap to stop' : state === 'thinking' ? 'Thinking…' : 'Tap to speak'}
        </div>
      </div>
      {note && <p className="hint center">{note}</p>}

      <div className="suggest">
        {suggestions.map((s) => (
          <button key={s.text} className="chip" disabled={state !== 'idle'} onClick={() => answer(s.text, s.code)}>
            {s.text}
          </button>
        ))}
      </div>

      {turns.map((t, i) => (
        <div key={i} className="turn">
          <div className="q">
            <small>You · {codeName(t.qLang)}</small>
            {t.q}
          </div>
          {t.a && (
            <div className="a">
              {t.a}
              <button className="iconbtn" onClick={() => speak(t.a!, t.qLang)} aria-label="Play">
                <Icon name="volume" size={20} />
              </button>
            </div>
          )}
          {t.error && <div className="error">{t.error}</div>}
          {!t.a && !t.error && <div className="a muted">…</div>}
        </div>
      ))}
    </div>
  );
}

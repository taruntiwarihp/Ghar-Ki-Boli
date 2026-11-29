'use client';

import { useEffect, useRef, useState } from 'react';
import { addBuckets, EMPTY, total, type Buckets } from '@/lib/classify';
import { homeLang } from '@/lib/langs';
import { closeMic, meter, openMic, recordTurn } from '@/lib/recorder';
import { STAR_SEC, streak, weekStars } from '@/lib/streak';
import { addSession, loadSessions, today, type Profile, type Session } from '@/lib/store';
import { fmtDuration, speak, stopSpeaking, transcribe } from '@/lib/voice';
import { BoliFace } from './BoliFace';

const MAX_TURNS = 6; // child replies per chat

type Line = { who: 'boli' | 'child'; text: string };
type Phase = 'idle' | 'thinking' | 'talking' | 'listening' | 'checking' | 'done';

export function Boli({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const lang = homeLang(profile.homeLanguage);
  const child = profile.childName || 'friend';
  const [phase, setPhase] = useState<Phase>('idle');
  const [lines, setLines] = useState<Line[]>([]);
  const [spoken, setSpoken] = useState<Buckets>(EMPTY);
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const running = useRef(false);
  const stopTurn = useRef<() => void>(() => {});
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => setSessions(loadSessions()), []);
  useEffect(() => bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), [lines, phase]);
  useEffect(() => () => {
    running.current = false;
    stopTurn.current();
    stopSpeaking();
  }, []);

  async function boliSays(history: Line[], end = false): Promise<Line[]> {
    setPhase('thinking');
    const res = await fetch('/api/boli', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ homeLanguage: profile.homeLanguage, childName: profile.childName, history, end }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? 'Boli could not answer');
    const next = [...history, { who: 'boli' as const, text: body.reply }];
    setLines(next);
    setPhase('talking');
    await speak(body.reply, lang.code);
    return next;
  }

  async function start() {
    setError('');
    setLines([]);
    setSpoken(EMPTY);
    let stream: MediaStream;
    try {
      stream = await openMic();
    } catch {
      setError('Microphone permission is needed to talk with Boli.');
      return;
    }
    const m = meter(stream);
    running.current = true;
    let history: Line[] = [];
    let said: Buckets = EMPTY;
    let talkSec = 0;
    let misses = 0;

    try {
      history = await boliSays(history);
      for (let turn = 0; turn < MAX_TURNS && running.current; turn++) {
        setPhase('listening');
        const t = recordTurn(stream, m.level);
        stopTurn.current = t.stop;
        const rec = await t.done;
        if (!running.current) break;

        let text = '';
        if (rec.heardSpeech) {
          setPhase('checking');
          const r = (await transcribe(rec.blob, 'chat', profile.homeLanguage)) as unknown as Buckets & { transcript: string };
          text = String(r.transcript ?? '').trim();
          said = addBuckets(said, r);
          talkSec += rec.seconds;
          setSpoken(said);
        }
        if (!text) {
          misses++;
          if (misses >= 2) break; // child walked away — end gently
        } else {
          misses = 0;
        }
        history = [...history, { who: 'child', text: text || '(no answer)' }];
        setLines(history);
        if (!running.current) break;
        history = await boliSays(history);
      }
      if (running.current && history.some((l) => l.who === 'child' && l.text !== '(no answer)')) {
        history = await boliSays(history, true);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    }

    running.current = false;
    m.close();
    closeMic(stream);
    if (total(said) >= 1) {
      addSession({
        id: crypto.randomUUID(),
        date: today(),
        capturedSec: Math.round(talkSec),
        buckets: said,
        hasBoth: said.homeSec > 0 && said.englishSec > 0,
        source: 'boli',
      });
      onSaved();
      setSessions(loadSessions());
    }
    setPhase('done');
  }

  function end() {
    running.current = false;
    stopTurn.current();
    stopSpeaking();
  }

  const days = weekStars(sessions);
  const run = streak(sessions);
  const todaySec = sessions.filter((s) => s.date === today()).reduce((a, s) => a + s.buckets.homeSec, 0);
  const mood = phase === 'talking' ? 'talking' : phase === 'listening' ? 'listening' : phase === 'thinking' || phase === 'checking' ? 'thinking' : phase === 'done' ? 'happy' : 'idle';
  const active = phase !== 'idle' && phase !== 'done';

  return (
    <div className="screen boli">
      <div className="stars" aria-label={`${run}-day streak`}>
        <div className="streak">{run > 0 ? `${run}-day streak` : 'Start a streak today'}</div>
        <div className="week-stars">
          {days.map((d) => (
            <span key={d.date} className={d.star ? 'on' : ''}>
              <i>★</i>
              <small>{d.label}</small>
            </span>
          ))}
        </div>
      </div>

      <div className="hero">
        <BoliFace mood={mood} />
        <h1>{active ? 'Boli' : `Talk with Boli`}</h1>
        <p className="lead">
          {phase === 'idle' && `Boli chats with ${profile.childName || 'your child'} in ${lang.name}.`}
          {phase === 'thinking' && 'Boli is thinking…'}
          {phase === 'talking' && 'Boli is talking…'}
          {phase === 'listening' && `Your turn, ${child}! Speak now.`}
          {phase === 'checking' && 'Boli is listening carefully…'}
          {phase === 'done' && (total(spoken) >= 1 ? `You spoke ${fmtDuration(spoken.homeSec)} of ${lang.name}!` : 'Let’s talk again soon!')}
        </p>
        {!active ? (
          <button className="primary big" onClick={start}>
            {phase === 'done' ? 'Talk again' : 'Start talking'}
          </button>
        ) : (
          <div className="row">
            {phase === 'listening' && (
              <button className="primary" onClick={() => stopTurn.current()}>I&apos;m done</button>
            )}
            <button className="ghost" onClick={end}>End chat</button>
          </div>
        )}
      </div>

      {phase === 'done' && todaySec >= STAR_SEC && <div className="earned">★ Star earned today!</div>}
      {phase === 'done' && todaySec < STAR_SEC && total(spoken) >= 1 && (
        <p className="hint center">Speak {Math.ceil(STAR_SEC - todaySec)} more seconds of {lang.name} today to earn a star.</p>
      )}

      {lines.length > 0 && (
        <div className="chatlog">
          {lines.map((l, i) => (
            <div key={i} className={l.who === 'boli' ? 'bubble boli-b' : 'bubble child-b'}>
              {l.text}
            </div>
          ))}
          <div ref={bottom} />
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

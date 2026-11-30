'use client';

import { useState } from 'react';
import { scoreAttempt, SOUNDS, WORDS, type Result, type Sound } from '@/lib/practice';
import { closeMic, openMic, recordClip } from '@/lib/recorder';
import { addPractice, today, type Profile } from '@/lib/store';
import { speak, stopSpeaking, transcribe } from '@/lib/voice';
import { Icon } from './Icon';

const ROUND = 5;

export function Practice({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const [sound, setSound] = useState<Sound>(profile.sound);
  const [idx, setIdx] = useState(0);
  const [state, setState] = useState<'idle' | 'recording' | 'checking'>('idle');
  const [last, setLast] = useState<{ result: Result; heard: string } | null>(null);
  const [round, setRound] = useState<Result[]>([]);
  const [error, setError] = useState('');

  const words = WORDS[sound];
  const word = words[idx % words.length];
  const child = profile.childName || 'your child';
  const finished = round.length >= ROUND;

  function pickSound(s: Sound) {
    setSound(s);
    setIdx(0);
    setRound([]);
    setLast(null);
  }

  async function sayIt() {
    // Stop "Hear it" / "Well done!" first, or the mic records the app saying the word.
    stopSpeaking();
    setError('');
    setLast(null);
    let stream: MediaStream;
    try {
      stream = await openMic();
    } catch {
      setError('Microphone permission is needed.');
      return;
    }
    setState('recording');
    const clip = recordClip(stream, 3);
    let rec: { blob: Blob };
    try {
      rec = await clip.done;
    } finally {
      closeMic(stream);
    }
    setState('checking');
    try {
      const r = await transcribe(rec.blob, 'practice');
      const heard = String(r.transcript ?? '');
      const result = scoreAttempt(word, heard);
      setLast({ result, heard });
      setRound((x) => [...x, result]);
      addPractice({ date: today(), sound, word, result });
      onSaved();
      if (result === 'correct') speak('Well done!', 'en-IN');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not check');
    }
    setState('idle');
  }

  function next() {
    setLast(null);
    setIdx((i) => i + 1);
  }

  const correct = round.filter((r) => r === 'correct').length;
  const counted = round.filter((r) => r !== 'unsure').length;

  return (
    <div className="screen">
      <h1>Practice</h1>
      <p className="lead">{child} hears a word and says it back.</p>

      <div className="chips">
        {SOUNDS.map((s) => (
          <button key={s.id} className={sound === s.id ? 'chip on' : 'chip'} onClick={() => pickSound(s.id)}>
            Sound {s.label}
          </button>
        ))}
      </div>

      {!finished ? (
        <div className="wordcard">
          <small>Word {round.length + 1} of {ROUND}</small>
          <div className="word">{word}</div>
          <div className="row">
            <button className="ghost big" onClick={() => speak(word, 'en-IN')} disabled={state !== 'idle'}>
              <Icon name="volume" size={18} /> Hear it
            </button>
            <button className="primary big" onClick={sayIt} disabled={state !== 'idle'}>
              {state === 'recording' ? 'Say it now…' : state === 'checking' ? 'Checking…' : 'Say it'}
            </button>
          </div>
          {last && (
            <div className={`result ${last.result}`}>
              {last.result === 'correct' ? '✓ Matched' : last.result === 'wrong' ? '✗ Try again' : 'Not sure'}
              <small>Heard: {last.heard || '(nothing clear)'}</small>
              <button className="ghost" onClick={next}>Next word →</button>
            </div>
          )}
        </div>
      ) : (
        <div className="card summary">
          <p>
            Round done: <b>{correct} of {counted}</b> matched{round.length - counted ? ` (${round.length - counted} unsure, not counted)` : ''}.
          </p>
          <button
            className="primary"
            onClick={() => {
              setRound([]);
              setIdx((i) => i + 1);
              setLast(null);
            }}
          >
            Another round
          </button>
        </div>
      )}

      <p className="hint">
        Practice aid, not a clinical score. Speech recognition sometimes hears a mispronounced word as correct, so
        &quot;matched&quot; can be generous. Use it between sessions with your speech therapist.
      </p>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

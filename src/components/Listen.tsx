'use client';

import { useEffect, useRef, useState } from 'react';
import { addBuckets, EMPTY, shares, total, type Buckets } from '@/lib/classify';
import { homeLang } from '@/lib/langs';
import { closeMic, meter, openMic, recordClip, SILENCE_PEAK } from '@/lib/recorder';
import { addSession, today, type Profile } from '@/lib/store';
import { fmtDuration, speak, stopSpeaking, transcribe } from '@/lib/voice';
import { Icon } from './Icon';
import { LangBar } from './LangBar';

const CLIP_SEC = 12; // short clips so the bar updates while you talk (Sarvam limit is 30 s)
const MAX_SESSION_SEC = 10 * 60;

type Phase = 'idle' | 'recording' | 'finishing' | 'done';

export function Listen({ profile }: { profile: Profile }) {
  const lang = homeLang(profile.homeLanguage);
  const [phase, setPhase] = useState<Phase>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [buckets, setBuckets] = useState<Buckets>(EMPTY);
  const [hasBoth, setHasBoth] = useState(false);
  const [level, setLevel] = useState(0);
  const [pending, setPending] = useState(0);
  const [errors, setErrors] = useState(0);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');
  const [captured, setCaptured] = useState(0);

  const running = useRef(false);
  const cancelled = useRef(false);
  const stopClip = useRef<() => void>(() => {});

  useEffect(() => () => {
    running.current = false;
    stopClip.current();
  }, []);

  async function start() {
    setError('');
    setSummary('');
    setBuckets(EMPTY);
    setHasBoth(false);
    setErrors(0);
    setCaptured(0);
    stopSpeaking();
    let stream: MediaStream;
    try {
      stream = await openMic();
    } catch (e) {
      setError(e instanceof Error && e.name !== 'NotAllowedError' ? e.message : 'Microphone permission is needed to record.');
      return;
    }
    const m = meter(stream);
    running.current = true;
    cancelled.current = false;
    setPhase('recording');
    const t0 = performance.now();
    const tick = window.setInterval(() => {
      const s = (performance.now() - t0) / 1000;
      setElapsed(s);
      setLevel(m.level());
      if (s >= MAX_SESSION_SEC) stop();
    }, 200);

    let sum: Buckets = EMPTY;
    let both = false;
    let capturedSec = 0;
    let failed = 0;
    const uploads: Promise<void>[] = [];

    while (running.current) {
      const clip = recordClip(stream, CLIP_SEC);
      stopClip.current = clip.stop;
      let rec: { blob: Blob; seconds: number };
      try {
        rec = await clip.done;
      } catch {
        failed++;
        break;
      }
      if (cancelled.current) break;
      capturedSec += rec.seconds;
      setCaptured(capturedSec);
      const peak = m.takePeak();
      if (peak < SILENCE_PEAK || rec.seconds < 1) continue; // silent: don't upload
      setPending((n) => n + 1);
      uploads.push(
        transcribe(rec.blob, 'listen', profile.homeLanguage)
          .then((r) => {
            const est = r as unknown as Buckets & { hasBoth: boolean };
            sum = addBuckets(sum, est);
            both = both || est.hasBoth;
            if (!cancelled.current) {
              setBuckets(sum);
              setHasBoth(both);
            }
          })
          .catch((e) => {
            if (cancelled.current) return; // a clip finishing after Cancel isn't an error
            failed++;
            setErrors(failed);
            setError(e instanceof Error ? e.message : 'Upload failed');
          })
          .finally(() => setPending((n) => n - 1)),
      );
    }

    window.clearInterval(tick);
    m.close();
    closeMic(stream);
    if (cancelled.current) {
      setPhase('idle');
      setElapsed(0);
      setBuckets(EMPTY);
      return;
    }
    setPhase('finishing');
    await Promise.all(uploads);

    const s = shares(sum);
    let text: string;
    if (!s || total(sum) < 2) {
      text = `Couldn't estimate this ${fmtDuration(capturedSec)} sample — not enough clear speech was recognised.`;
    } else {
      const vsGoal =
        s.home >= profile.goalPct ? `That meets your ${profile.goalPct}% goal.` : `Your goal is ${profile.goalPct}%.`;
      text = `Estimate from this ${fmtDuration(capturedSec)} sample: ${lang.name} ${s.home}%, English ${s.english}%, unclear ${s.unclear}%. ${vsGoal}`;
      addSession({ id: crypto.randomUUID(), date: today(), capturedSec: Math.round(capturedSec), buckets: sum, hasBoth: both });
    }
    setSummary(text);
    setPhase('done');
    speak(text, 'en-IN');
  }

  function stop() {
    running.current = false;
    stopClip.current();
  }

  function cancel() {
    cancelled.current = true;
    stop();
  }

  const s = shares(buckets);
  const below = s && s.home < profile.goalPct;
  const child = profile.childName || 'your child';

  return (
    <div className="screen">
      <div className="hero">
        <h1>How much {lang.name} at home?</h1>
        <p className="lead">Tap the mic during dinner or play.</p>
        <div className="ring" style={{ ['--s' as string]: phase === 'recording' ? 1 + Math.min(level * 10, 0.5) : 0 }}>
          <button
            className={phase === 'recording' ? 'mic on' : 'mic'}
            onClick={phase === 'recording' ? stop : start}
            disabled={phase === 'finishing'}
            aria-label={phase === 'recording' ? 'Stop' : 'Start listening'}
          >
            <Icon name={phase === 'recording' ? 'stop' : 'mic'} size={56} />
          </button>
        </div>
        <div className="mic-label">
          {phase === 'recording'
            ? `Listening · ${fmtDuration(elapsed)} · tap to stop`
            : phase === 'finishing'
              ? 'Working it out…'
              : 'Tap to start'}
        </div>
        {phase === 'recording' && (
          <button className="ghost cancel" onClick={cancel}>Cancel</button>
        )}
      </div>

      {(phase !== 'idle' || summary) && (
        <div className="card">
          <div className="card-head">
            <b>This sample</b>
            <small>{fmtDuration(captured)} recorded{pending > 0 ? ' · processing…' : ''}</small>
          </div>
          <LangBar buckets={buckets} homeName={lang.name} goalPct={profile.goalPct} />
          {hasBoth && <span className="badge">Mixed: both languages heard</span>}
          <small className="hint">Estimate of recognised speech in this sample only — not the whole day. Grey = unclear.</small>
        </div>
      )}

      {summary && (
        <div className="card summary">
          <p>{summary}</p>
          <button className="ghost" onClick={() => speak(summary, 'en-IN')}>
            <Icon name="volume" size={18} /> Play again
          </button>
        </div>
      )}

      {phase === 'done' && below && (
        <div className="card tip">
          <b>Small idea for tonight</b>
          <p>Ask {child} about their day in {lang.name} at dinner, and answer back only in {lang.name} for 10 minutes.</p>
        </div>
      )}

      {error && (
        <p className="error">
          {error}
          {errors > 1 ? ` (${errors} clips failed)` : ''}
        </p>
      )}
    </div>
  );
}

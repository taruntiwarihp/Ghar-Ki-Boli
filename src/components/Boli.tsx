'use client';

import { useEffect, useRef, useState } from 'react';
import { badges as allBadges, newBadges, type Badge } from '@/lib/badges';
import { addBuckets, classifyWord, EMPTY, total, type Buckets } from '@/lib/classify';
import { homeLang } from '@/lib/langs';
import { closeMic, meter, openMic, recordTurn } from '@/lib/recorder';
import { dayTotals, STAR_WORDS, streak, weekStars } from '@/lib/streak';
import { addSession, loadSessions, today, type Profile, type Session } from '@/lib/store';
import { speak, stopSpeaking, transcribe } from '@/lib/voice';
import { BoliFace } from './BoliFace';

const MAX_TURNS = 6; // child replies per chat

const TOPICS = [
  { id: 'day', icon: '☀️', label: 'My day' },
  { id: 'food', icon: '🍛', label: 'Food' },
  { id: 'animals', icon: '🐘', label: 'Animals' },
  { id: 'family', icon: '👵', label: 'Family' },
  { id: 'story', icon: '📖', label: 'Story' },
];

type Line = { who: 'boli' | 'child'; text: string };

/** Splits text into words, keeping spaces, and marks the home-language words. */
function splitWords(text: string, script: [number, number]) {
  return text.split(/(\s+)/).map((part) => {
    const word = part.replace(/[^\p{L}\p{M}]/gu, '');
    return { part, word, home: !!word && classifyWord(word, script) === 'home' };
  });
}

type Phase = 'idle' | 'thinking' | 'talking' | 'listening' | 'checking' | 'done';

export function Boli({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const lang = homeLang(profile.homeLanguage);
  const childName = profile.childName || '';
  const [phase, setPhase] = useState<Phase>('idle');
  const [topic, setTopic] = useState('day');
  const [lines, setLines] = useState<Line[]>([]);
  const [words, setWords] = useState(0); // home-language words this chat
  const [newStar, setNewStar] = useState(false);
  const [saidWords, setSaidWords] = useState<string[]>([]); // this chat only, never saved
  const [earnedNow, setEarnedNow] = useState<Badge[]>([]);
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const running = useRef(false);
  const stopTurn = useRef<() => void>(() => {});
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSessions(loadSessions());
  }, []);
  // Braces matter: newer Chrome returns a Promise from scrollIntoView, and an effect
  // must return nothing or a cleanup function (returning it crashed the screen).
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [lines, phase]);
  useEffect(
    () => () => {
      running.current = false;
      stopTurn.current();
      stopSpeaking();
    },
    [],
  );

  async function boliSays(history: Line[], end = false): Promise<Line[]> {
    setPhase('thinking');
    const res = await fetch('/api/boli', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ homeLanguage: profile.homeLanguage, childName, history, end, topic }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? 'Boli could not answer');
    const next = [...history, { who: 'boli' as const, text: body.reply }];
    setLines(next);
    if (!running.current) return next; // "End chat" was tapped while Boli was thinking
    setPhase('talking');
    await speak(body.reply, lang.code);
    return next;
  }

  async function start() {
    setError('');
    setLines([]);
    setWords(0);
    setNewStar(false);
    setSaidWords([]);
    setEarnedNow([]);
    const badgesBefore = allBadges(sessions);
    const heard: string[] = [];
    let stream: MediaStream;
    try {
      stream = await openMic();
    } catch {
      setError('Microphone permission is needed to talk with Boli.');
      return;
    }
    const m = meter(stream);
    running.current = true;
    const before = dayTotals(sessions, today());
    const hadStar = before.words >= STAR_WORDS || before.sec >= 15;
    let history: Line[] = [];
    let said: Buckets = EMPTY;
    let homeWords = 0;
    let talkSec = 0;
    let misses = 0;

    try {
      history = await boliSays(history);
      for (let turn = 0; turn < MAX_TURNS && running.current; turn++) {
        setPhase('listening');
        const t = recordTurn(stream, m.level, { maxSec: 15, quietSec: 1.3, waitSec: 6 });
        stopTurn.current = t.stop;
        const rec = await t.done;
        if (!running.current) break;

        let text = '';
        if (rec.heardSpeech) {
          setPhase('checking');
          const r = (await transcribe(rec.blob, 'chat', profile.homeLanguage)) as unknown as Buckets & {
            transcript: string;
            homeWords: number;
          };
          text = String(r.transcript ?? '').trim();
          for (const w of splitWords(text, lang.script)) {
            if (w.home && !heard.includes(w.word)) heard.push(w.word);
          }
          setSaidWords([...heard]);
          said = addBuckets(said, r);
          homeWords += r.homeWords ?? 0;
          talkSec += rec.seconds;
          setWords(homeWords);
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
        homeWords,
        topic,
      });
      onSaved();
      const all = loadSessions();
      setSessions(all);
      setEarnedNow(newBadges(badgesBefore, allBadges(all)));
      const after = dayTotals(all, today());
      if (!hadStar && (after.words >= STAR_WORDS || after.sec >= 15)) setNewStar(true);
    }
    setPhase('done');
  }

  function end() {
    running.current = false;
    stopTurn.current();
    stopSpeaking();
  }

  async function share() {
    const who = childName || 'Our child';
    // The real words make it personal for grandparents: "said पानी, खाना, मम्मी…"
    const sample = saidWords.slice(0, 8).join(', ');
    const text = `${who} said ${todayWords} ${lang.name} words today with Boli${sample ? `: ${sample}${saidWords.length > 8 ? '…' : ''}` : ''}! ${run > 1 ? `${run}-day streak ★` : '★'} — Ghar Ki Boli`;
    if (navigator.share) {
      navigator.share({ text }).catch(() => {});
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }
  }

  const days = weekStars(sessions);
  const run = streak(sessions);
  const todayWords = dayTotals(sessions, today()).words;
  const toStar = Math.max(0, STAR_WORDS - todayWords);
  const badgeList = allBadges(sessions);
  const mood =
    phase === 'talking' ? 'talking'
    : phase === 'listening' ? 'listening'
    : phase === 'thinking' || phase === 'checking' ? 'thinking'
    : phase === 'done' ? 'happy'
    : 'idle';
  const active = phase !== 'idle' && phase !== 'done';

  return (
    <div className="screen boli">
      <div className="stars" aria-label={`${run}-day streak`}>
        <div className="streak">
          <span>{run > 0 ? <><b>{run}</b>-day streak</> : 'Start a streak today'}</span>
          <small>{toStar > 0 ? `${toStar} more ${lang.name} words for today’s star` : 'Today’s star earned!'}</small>
        </div>
        <div className="week-stars">
          {days.map((d) => (
            <span key={d.date} className={d.star ? 'on' : ''}>
              <i>★</i>
              <small>{d.label}</small>
            </span>
          ))}
        </div>
      </div>

      {newStar && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 6) * 0.12}s`, background: ['#fbbc04', '#1a73e8', '#34a853', '#ea4335'][i % 4] }} />
          ))}
        </div>
      )}

      <div className="hero">
        <BoliFace mood={mood} />
        {active && words > 0 && (
          <div className="wordcount" key={words}>
            {words} {lang.name} {words === 1 ? 'word' : 'words'}!
          </div>
        )}
        <h1>{active ? 'Boli' : 'Talk with Boli'}</h1>
        <p className="lead">
          {phase === 'idle' && `Pick a topic, then chat in ${lang.name}.`}
          {phase === 'thinking' && 'Boli is thinking…'}
          {phase === 'talking' && 'Boli is talking…'}
          {phase === 'listening' && `Your turn${childName ? `, ${childName}` : ''}! Speak now.`}
          {phase === 'checking' && 'Boli is listening carefully…'}
          {phase === 'done' && (words > 0 ? `You said ${words} ${lang.name} words!` : 'Let’s talk again soon!')}
        </p>

        {!active && (
          <div className="topics">
            {TOPICS.map((t) => (
              <button key={t.id} className={topic === t.id ? 'topic on' : 'topic'} onClick={() => setTopic(t.id)}>
                <span>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        )}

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

      {phase === 'done' && newStar && <div className="earned">★ Star earned today!</div>}
      {phase === 'done' && saidWords.length > 0 && (
        <div className="said">
          <small>{lang.name} words you said</small>
          <div>{saidWords.map((w) => <mark key={w} className="hw">{w}</mark>)}</div>
        </div>
      )}
      {!active && (
        <div className="badges">
          {badgeList.map((b) => (
            <div key={b.id} className={`badge-st${b.earned ? ' on' : ''}${earnedNow.some((n) => n.id === b.id) ? ' new' : ''}`} title={b.hint}>
              <span>{b.icon}</span>
              <small>{b.label}</small>
            </div>
          ))}
        </div>
      )}
      {phase === 'done' && earnedNow.length > 0 && (
        <div className="earned">New badge: {earnedNow.map((b) => `${b.icon} ${b.label}`).join(' · ')}!</div>
      )}
      {phase === 'done' && todayWords > 0 && (
        <div className="center">
          <button className="ghost" onClick={share}>Share with Dadi / Paati</button>
        </div>
      )}

      {lines.length > 0 && (
        <div className="chatlog">
          {lines.map((l, i) =>
            l.who === 'child' && l.text === '(no answer)' ? (
              <div key={i} className="bubble child-b quiet">…</div>
            ) : (
              <div key={i} className={l.who === 'boli' ? 'bubble boli-b' : 'bubble child-b'}>
                {l.who === 'boli'
                  ? l.text
                  : splitWords(l.text, lang.script).map((w, j) => (w.home ? <mark key={j} className="hw">{w.part}</mark> : w.part))}
              </div>
            ),
          )}
          <div ref={bottom} />
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

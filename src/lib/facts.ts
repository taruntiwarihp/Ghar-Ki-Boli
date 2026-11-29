// Builds the small fact sheet the Ask route answers from, and the per-day series
// the Week view draws. Works on real or sample data alike.

import { addBuckets, EMPTY, shares, total, type Buckets } from './classify';
import type { PracticeAttempt, Profile, Session } from './store';
import { today } from './store';
import { homeLang } from './langs';

export type Day = {
  date: string;
  label: string; // Mon, Tue …
  capturedSec: number;
  sessions: number;
  buckets: Buckets; // family listening only (Boli chats are the child's own speech, kept apart)
  boliWords: number; // home-language words the child said with Boli
  practice: { correct: number; wrong: number; unsure: number };
};

export function lastDays(sessions: Session[], practice: PracticeAttempt[], n = 7): Day[] {
  const days: Day[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const date = today(d);
    const all = sessions.filter((s) => s.date === date);
    const ss = all.filter((s) => s.source !== 'boli');
    const pp = practice.filter((p) => p.date === date);
    days.push({
      date,
      label: i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' }),
      capturedSec: ss.reduce((a, s) => a + s.capturedSec, 0),
      sessions: ss.length,
      buckets: ss.reduce((a, s) => addBuckets(a, s.buckets), EMPTY),
      boliWords: all.filter((s) => s.source === 'boli').reduce((a, s) => a + (s.homeWords ?? 0), 0),
      practice: {
        correct: pp.filter((p) => p.result === 'correct').length,
        wrong: pp.filter((p) => p.result === 'wrong').length,
        unsure: pp.filter((p) => p.result === 'unsure').length,
      },
    });
  }
  return days;
}

export function weekTotals(days: Day[]) {
  const buckets = days.reduce((a, d) => addBuckets(a, d.buckets), EMPTY);
  const capturedSec = days.reduce((a, d) => a + d.capturedSec, 0);
  const sessions = days.reduce((a, d) => a + d.sessions, 0);
  const correct = days.reduce((a, d) => a + d.practice.correct, 0);
  const wrong = days.reduce((a, d) => a + d.practice.wrong, 0);
  const boliWords = days.reduce((a, d) => a + d.boliWords, 0);
  return { buckets, capturedSec, sessions, correct, wrong, boliWords };
}

export function practicePct(correct: number, wrong: number): number | null {
  const n = correct + wrong; // "unsure" is left out on purpose
  return n ? Math.round((correct / n) * 100) : null;
}

export function buildFacts(profile: Profile, sessions: Session[], practice: PracticeAttempt[], isSample: boolean) {
  const lang = homeLang(profile.homeLanguage);
  const days = lastDays(sessions, practice.filter((p) => p.sound === profile.sound));
  const week = weekTotals(days);
  const todayDay = days[days.length - 1];
  const pct = (b: Buckets) => {
    const s = shares(b);
    return s ? { [`${lang.name}Pct`]: s.home, EnglishPct: s.english, UnclearPct: s.unclear } : 'no usable speech recorded';
  };
  return {
    note: 'All language numbers are ESTIMATES from short recorded samples, not the whole day.',
    dataIsSample: isSample,
    child: profile.childName || 'the child',
    homeLanguage: lang.name,
    goal: `${profile.goalPct}% ${lang.name} in recorded samples`,
    today: {
      minutesRecorded: Math.round(todayDay.capturedSec / 60),
      split: pct(todayDay.buckets),
    },
    last7Days: {
      sessions: week.sessions,
      minutesRecorded: Math.round(week.capturedSec / 60),
      split: pct(week.buckets),
      perDay: days.map((d) => ({
        day: d.label,
        minutesRecorded: Math.round(d.capturedSec / 60),
        homePct: total(d.buckets) >= 1 ? shares(d.buckets)!.home : null,
      })),
    },
    talkWithBoli: {
      note: `the child's OWN ${lang.name} words in chats with the Boli buddy`,
      homeWordsToday: todayDay.boliWords,
      homeWordsLast7Days: week.boliWords,
    },
    repeatPractice: {
      sound: profile.sound.toUpperCase(),
      attemptsLast7Days: week.correct + week.wrong,
      correctPct: practicePct(week.correct, week.wrong),
      note: 'practice aid, not a clinical score',
    },
  };
}

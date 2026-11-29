import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyWord, estimateClip, shares } from '../classify.ts';
import { scoreAttempt } from '../practice.ts';

const TAMIL: [number, number] = [0x0b80, 0x0bff];

test('classifies words by script', () => {
  assert.equal(classifyWord('சாப்பாடு', TAMIL), 'home');
  assert.equal(classifyWord('dinner,', TAMIL), 'english');
  assert.equal(classifyWord('खाना', TAMIL), 'unclear'); // Hindi script when home is Tamil
  assert.equal(classifyWord('123', TAMIL), 'unclear');
});

test('time comes from timestamps only; mixed is a badge, not a bucket', () => {
  const est = estimateClip(
    [
      { text: 'dinner', start: 0, end: 0.5 },
      { text: 'ready', start: 0.5, end: 1 },
      { text: 'சாப்பிடு', start: 1, end: 2 },
      { text: 'untimed', start: null, end: null },
    ],
    TAMIL,
  );
  assert.equal(est.englishSec, 1);
  assert.equal(est.homeSec, 1);
  assert.equal(est.unclearSec, 0);
  assert.equal(est.hasBoth, true);
  assert.equal(est.words, 3);
});

test('no usable speech gives no percentage', () => {
  assert.equal(shares({ homeSec: 0, englishSec: 0.3, unclearSec: 0 }), null);
  assert.deepEqual(shares({ homeSec: 3, englishSec: 6, unclearSec: 1 }), { home: 30, english: 60, unclear: 10 });
});

test('repeat check scoring', () => {
  assert.equal(scoreAttempt('rabbit', 'Rabbit.'), 'correct');
  assert.equal(scoreAttempt('red', 'wed'), 'wrong');
  assert.equal(scoreAttempt('carrot', 'carot'), 'correct');
  assert.equal(scoreAttempt('rabbit', 'wabbit'), 'wrong'); // first letter is the target sound
  assert.equal(scoreAttempt('sun', ''), 'unsure');
});

import { streak, starDays, STAR_SEC, STAR_WORDS } from '../streak.ts';

test('a day with enough home-language words earns a star', () => {
  const day = { date: '2026-11-29', buckets: { homeSec: 4 }, homeWords: STAR_WORDS };
  assert.ok(starDays([day]).has('2026-11-29'));
  assert.ok(!starDays([{ ...day, homeWords: STAR_WORDS - 1 }]).has('2026-11-29'));
});

test('stars need enough home-language speech; streak counts back from today or yesterday', () => {
  const now = new Date(2026, 10, 29);
  const s = (d: number, sec: number) => ({ date: `2026-11-${d}`, buckets: { homeSec: sec } });
  assert.ok(starDays([s(29, STAR_SEC)]).has('2026-11-29'));
  assert.ok(!starDays([s(29, STAR_SEC - 1)]).has('2026-11-29'));
  assert.equal(streak([s(27, 20), s(28, 20), s(29, 10), s(29, 10)], now), 3);
  assert.equal(streak([s(27, 20), s(28, 20)], now), 2); // today not done yet: streak kept
  assert.equal(streak([s(26, 20), s(28, 0)], now), 0);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { badges, newBadges } from '../badges.ts';

const NOW = new Date(2026, 10, 30, 20, 0);
const day = (d: number) => `2026-11-${String(d).padStart(2, '0')}`;
const chat = (d: number, homeWords: number, topic = 'day') =>
  ({ date: day(d), buckets: { homeSec: 0 }, homeWords, source: 'boli', topic });

test('no sessions: nothing earned', () => {
  assert.deepEqual(badges([], NOW).filter((b) => b.earned), []);
});

test('earns first chat, word star, storyteller, streak and 50 words', () => {
  const earned = (s: ReturnType<typeof chat>[]) => badges(s, NOW).filter((b) => b.earned).map((b) => b.id);
  assert.deepEqual(earned([chat(30, 3)]), ['first']);
  assert.deepEqual(earned([chat(30, 12, 'story')]), ['first', 'star', 'story']);
  assert.deepEqual(earned([chat(28, 10), chat(29, 10), chat(30, 31)]), ['first', 'star', 'streak3', 'words50']);
});

test('newBadges lists only what this chat added', () => {
  const before = badges([chat(30, 3)], NOW);
  const after = badges([chat(30, 3), chat(30, 9)], NOW);
  assert.deepEqual(newBadges(before, after).map((b) => b.id), ['star']);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLimiter } from '../rateLimit.ts';

test('allows up to the limit per key, then refuses until the window passes', () => {
  const allow = createLimiter(3, 1000);
  assert.equal(allow('a', 0), true);
  assert.equal(allow('a', 10), true);
  assert.equal(allow('a', 20), true);
  assert.equal(allow('a', 30), false); // 4th inside the window
  assert.equal(allow('b', 30), true); // other callers unaffected
  assert.equal(allow('a', 1001), true); // first hit has aged out
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { fetchSeason } = require('../lib/f1');

test('does not retry a non-transient F1 HTTP error', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return { ok: false, status: 403 }; });
  await assert.rejects(fetchSeason(2026), /F1 API 403/);
  assert.equal(calls, 1);
});

test('retries a transient F1 error and returns the recovered schedule', async (t) => {
  let calls = 0;
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return calls === 1
      ? { ok: false, status: 504 }
      : { ok: true, json: async () => ({ MRData: { RaceTable: { Races: [{ round: '1' }] } } }) };
  });
  assert.deepEqual(await fetchSeason(2026), [{ round: '1' }]);
  assert.equal(calls, 2);
});

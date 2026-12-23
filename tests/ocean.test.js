import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/ocean.js';

test('Ocean storage adapter and public fields', async (t) => {
  const seen = [],
    records = new Map();
  let hits = 0,
    entry;
  t.mock.method(globalThis, 'fetch', async (url, { body }) => {
    const [cmd, key, value, arg, data] = JSON.parse(body);
    seen.push(body);
    let result;
    if (cmd === 'EVAL') result = ++hits;
    else if (cmd === 'SET') records.set(key, value);
    else if (cmd === 'GET') result = records.get(key);
    else if (cmd === 'ZADD') entry = [data, arg];
    else if (cmd === 'ZRANGE') result = entry;
    return Response.json({ result });
  });
  async function call(body) {
    const res = {
      statusCode: 200,
      status(n) {
        this.statusCode = n;
        return this;
      },
      json(x) {
        this.data = x;
      },
      setHeader() {},
    };
    await handler({ headers: { 'content-type': 'application/json' }, method: 'POST', body }, res);
    return res;
  }
  process.env.OCEAN_SECRET = '';
  assert.equal((await call({ action: 'list' })).statusCode, 503);
  Object.assign(process.env, {
    OCEAN_SECRET: 'x'.repeat(48),
    UPSTASH_REDIS_REST_URL: 'https://redis.invalid',
    UPSTASH_REDIS_REST_TOKEN: 'test',
  });
  const lookup = { wa: '628000000001', code: 'a test phrase for two devices' };
  const profile = { species: 'clownfish', xp: 1, coins: 1, missions: [], zones: ['pier'], style: null };
  assert.equal((await call({ action: 'save', ...lookup, profile })).statusCode, 200);
  assert.deepEqual((await call({ action: 'load', ...lookup })).data, { profile });
  assert.equal((await call({ action: 'load', ...lookup, code: 'different secret' })).statusCode, 404);
  assert.equal((await call({ action: 'save', ...lookup, profile: { ...profile, wa: lookup.wa } })).statusCode, 400);
  const score = { name: 'Marlin', country: 'ID', ms: 115354, species: 'manta' };
  assert.equal((await call({ action: 'score', score })).statusCode, 200);
  assert.deepEqual((await call({ action: 'list' })).data, { rows: [score] });
  assert.equal((await call({ action: 'score', score: { ...score, name: lookup.wa } })).statusCode, 400);
  assert.equal(
    seen.some((s) => s.includes(lookup.wa) || s.includes(lookup.code)),
    false
  );
  hits = 20;
  assert.equal((await call({ action: 'list' })).statusCode, 429);
});

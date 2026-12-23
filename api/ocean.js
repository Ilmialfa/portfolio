import { createHmac } from 'node:crypto';
const species = ['clownfish', 'butterfly', 'manta', 'turtle', 'dolphin', 'shark', 'orca', 'whale'];
const missions = ['project', 'article', 'race', 'reef', 'cave', 'bio25', 'bio50', 'bio100'];
const zones = [
  'pier',
  'beach',
  'projects',
  'profile',
  'achievements',
  'experiences',
  'education',
  'socials',
  'skills',
  'publications',
  'cave',
];
const bounded = (x, max) => Number.isSafeInteger(x) && x >= 0 && x <= max;
const fields = (v, keys) =>
  v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join(',') === keys.split(' ').sort().join(',');
const subset = (a, valid) =>
  Array.isArray(a) && a.length <= valid.length && a.every((v) => valid.includes(v)) && new Set(a).size === a.length;
function profile(p) {
  if (
    !fields(p, 'species xp coins style missions zones') ||
    !bounded(p.xp, 1000000) ||
    !bounded(p.coins, 10000) ||
    !subset(p.missions, missions) ||
    !subset(p.zones, zones) ||
    !species.includes(p.species)
  )
    return false;
  const s = p.style;
  return (
    s === null ||
    (fields(s, 'primary secondary accent glow charm pattern') &&
      [s.primary, s.secondary, s.accent].every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) &&
      ['bars', 'dots', 'plain'].includes(s.pattern) &&
      typeof s.glow === 'boolean' &&
      typeof s.charm === 'boolean')
  );
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const fail = (code) => res.status(code).json({ ok: false });
  if (req.method !== 'POST') return fail(405);
  if (!req.headers['content-type']?.startsWith('application/json') || req.headers['sec-fetch-site'] === 'cross-site')
    return fail(403);
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token, OCEAN_SECRET: key } = process.env;
  if (!url || !token || !key || key.length < 32) return fail(503);
  const digest = (value) => createHmac('sha256', key).update(value).digest('hex');
  async function redis(...cmd) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmd),
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) throw Error();
    const { result, error } = await response.json();
    if (error) throw Error();
    return result;
  }
  try {
    const data = req.body;
    if (!data || JSON.stringify(data).length > 2048) return fail(400);
    const rate =
      'tide:rate:' +
      digest(String(req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown')) +
      ':' +
      Math.floor(Date.now() / 60000);
    const hits = await redis(
      'EVAL',
      "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],70) end; return n",
      1,
      rate
    );
    if (hits > 20) return fail(429);
    const board = 'tide:circuit3:v2';
    if (data.action === 'list' && fields(data, 'action')) {
      const values = await redis('ZRANGE', board, 0, 19, 'WITHSCORES'),
        rows = [];
      for (let i = 0; i < values.length; i += 2) {
        const { name, country, species } = JSON.parse(values[i]);
        rows.push({ name, country, species, ms: Number(values[i + 1]) });
      }
      return res.json({ rows });
    }
    if (data.action === 'score' && fields(data, 'action score') && fields(data.score, 'name country species ms')) {
      const { name, country, species: fish, ms } = data.score;
      if (
        typeof name !== 'string' ||
        !name.trim() ||
        !/^([\p{L} .'-]{1,24})$/u.test(name) ||
        typeof country !== 'string' ||
        !/^[A-Z]{2}$/.test(country) ||
        !species.includes(fish) ||
        !bounded(ms, 3600000) ||
        ms < 45000
      )
        return fail(400);
      await redis('ZADD', board, 'LT', ms, JSON.stringify({ name, country, species: fish }));
      await redis('ZREMRANGEBYRANK', board, 500, -1);
      return res.json({ ok: true });
    }
    const save = data.action === 'save';
    if (
      !(save || data.action === 'load') ||
      !fields(data, save ? 'action wa code profile' : 'action wa code') ||
      typeof data.wa !== 'string' ||
      !/^\d{8,15}$/.test(data.wa) ||
      typeof data.code !== 'string' ||
      data.code.length < 12 ||
      data.code.length > 100
    )
      return fail(400);
    // Possession of a public phone number alone never authorizes a read or write.
    const id = 'tide:fish:' + digest('profile:' + data.wa + ':' + data.code);
    if (save) {
      if (!profile(data.profile)) return fail(400);
      await redis('SET', id, JSON.stringify(data.profile), 'EX', 31536000);
      return res.json({ ok: true });
    }
    const value = await redis('GET', id);
    if (!value) return fail(404);
    return res.json({ profile: JSON.parse(value) });
  } catch {
    return fail(503);
  }
}

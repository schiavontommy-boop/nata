const { RESERVED, norm, load, save } = require('./_namesStore');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    const db = await load();
    return res.status(200).json({ count: Object.keys(db).length });
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    body = body || {};
    const displayName = String(body.displayName || body.name || '')
      .trim().replace(/\s+/g, ' ').slice(0, 30);
    const key = norm(body.key || displayName);
    if (key.length < 2) return res.status(400).json({ ok: false, error: 'too_short' });
    if (RESERVED.has(key)) return res.status(409).json({ ok: false, error: 'reserved' });
    const db = await load();
    if (db[key]) return res.status(409).json({ ok: false, error: 'taken' });
    db[key] = { displayName: displayName || key, createdAt: new Date().toISOString() };
    await save(db);
    return res.status(201).json({ ok: true, key, displayName: db[key].displayName });
  }

  return res.status(405).json({ ok: false, error: 'method' });
};

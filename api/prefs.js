/**
 * Esempio prefs con Vercel KV (come da documentazione).
 * GET  /api/prefs  → legge
 * POST /api/prefs  → aggiorna body JSON
 */
const { getPrefs, updatePrefs } = require('./_kv');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    const prefs = await getPrefs('prefs');
    return res.status(200).json(prefs || {});
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    await updatePrefs(body || {}, 'prefs');
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ ok: false, error: 'method' });
};

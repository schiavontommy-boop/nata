const { touch, stats } = require('./_presenceStore');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    return res.status(200).json(await stats());
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    body = body || {};
    const id = String(body.id || body.clientId || '').slice(0, 80);
    if (!id) return res.status(400).json({ ok: false, error: 'missing_id' });
    const s = await touch(id, { name: body.name || '' });
    return res.status(200).json({ ok: true, ...s });
  }

  return res.status(405).json({ ok: false, error: 'method' });
};

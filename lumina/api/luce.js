const { total, add } = require('./_luceStore');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    return res.status(200).json(await total());
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    body = body || {};
    const delta = Number(body.delta || body.luce || 0) || 0;
    const id = String(body.id || body.clientId || '').slice(0, 80);
    const s = await add(delta, { id });
    return res.status(200).json({ ok: true, ...s });
  }

  return res.status(405).json({ ok: false, error: 'method' });
};

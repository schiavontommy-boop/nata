const { norm, load, save } = require('../_namesStore');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const key = norm(decodeURIComponent(req.query.key || ''));
  if (!key) return res.status(400).json({ ok: false, error: 'empty' });

  if (req.method === 'GET') {
    const db = await load();
    const row = db[key];
    if (!row) return res.status(200).json({ exists: false });
    return res.status(200).json({ exists: true, displayName: row.displayName || key });
  }

  if (req.method === 'DELETE') {
    const db = await load();
    if (!db[key]) return res.status(200).json({ ok: true, freed: false });
    delete db[key];
    await save(db);
    return res.status(200).json({ ok: true, freed: true });
  }

  return res.status(405).json({ ok: false, error: 'method' });
};

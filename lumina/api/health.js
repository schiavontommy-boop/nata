const { hasKv } = require('./_kv');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    ok: true,
    service: 'lumina-api',
    kv: hasKv(),
    time: new Date().toISOString()
  });
};

/**
 * Lumina — API unicità globale dei nomi (solo Node standard, zero dipendenze)
 *
 *   POST   /api/names          { key, displayName }
 *   GET    /api/names/:key
 *   DELETE /api/names/:key
 *   GET    /api/names          → { count }
 *   GET    /api/health
 *   GET/POST /api/luce
 *   static ../public
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || 3847;
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'names.json');
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const RESERVED = new Set([
  'lumina', 'admin', 'amministratore', 'creatore', 'moderatore',
  'natale', 'babbo natale', 'santa claus', 'babbo', 'santa'
]);

function ensureData() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '{}', 'utf8');
}

function loadNames() {
  ensureData();
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8') || '{}'); }
  catch { return {}; }
}

function saveNames(obj) {
  ensureData();
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj), 'utf8');
  fs.renameSync(tmp, DATA_FILE);
}

function norm(t) {
  return String(t || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function send(res, status, body, extraHeaders) {
  const data = typeof body === 'string' ? body : JSON.stringify(body);
  const headers = Object.assign({
    'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store'
  }, extraHeaders || {});
  res.writeHead(status, headers);
  res.end(data);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let buf = '';
    req.on('data', c => {
      buf += c;
      if (buf.length > 64 * 1024) { reject(new Error('too_large')); req.destroy(); }
    });
    req.on('end', () => resolve(buf));
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR)) return send(res, 403, { error: 'forbidden' });
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const index = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(index)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(index).pipe(res);
      return;
    }
    return send(res, 404, { error: 'not_found' });
  }
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}


// --- presence ---
const PRESENCE_FILE = path.join(DATA_DIR, 'presence.json');
const LUCE_FILE = path.join(DATA_DIR, 'luce.json');
const ONLINE_MS = 5 * 60 * 1000;
function loadPresence() {
  ensureData();
  try { return JSON.parse(fs.readFileSync(PRESENCE_FILE, 'utf8') || '{}'); } catch { return {}; }
}
function savePresence(obj) {
  ensureData();
  const tmp = PRESENCE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj), 'utf8');
  fs.renameSync(tmp, PRESENCE_FILE);
}
function presenceStats(db) {
  const now = Date.now();
  let total = 0, online = 0;
  for (const k of Object.keys(db || {})) {
    total++;
    if ((db[k].last || 0) >= now - ONLINE_MS) online++;
  }
  return { total, online, updatedAt: new Date(now).toISOString() };
}
function presenceTouch(id, name) {
  const key = String(id || '').slice(0, 80);
  if (!key) return presenceStats(loadPresence());
  const db = loadPresence();
  const now = Date.now();
  const prev = db[key] || {};
  db[key] = { first: prev.first || now, last: now, name: name || prev.name || '', hits: (prev.hits || 0) + 1 };
  const cutoff = now - 30 * 24 * 60 * 60 * 1000;
  for (const k of Object.keys(db)) if ((db[k].last || 0) < cutoff) delete db[k];
  savePresence(db);
  return presenceStats(db);
}


// --- community luce ---
function loadLuce() {
  ensureData();
  try {
    const o = JSON.parse(fs.readFileSync(LUCE_FILE, 'utf8') || '{}');
    return { luce: Math.max(0, (o && o.luce) | 0) };
  } catch { return { luce: 0 }; }
}
function saveLuce(obj) {
  ensureData();
  const tmp = LUCE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj || { luce: 0 }), 'utf8');
  fs.renameSync(tmp, LUCE_FILE);
}
function luceTotal() {
  return Object.assign(loadLuce(), { updatedAt: new Date().toISOString() });
}
function luceAdd(delta, id) {
  const d = Math.max(0, Math.min(5000, Math.floor(Number(delta) || 0)));
  const db = loadLuce();
  db.luce = Math.max(0, (db.luce | 0) + d);
  if (id) { db.lastId = String(id).slice(0, 80); db.lastAt = Date.now(); }
  saveLuce(db);
  return Object.assign({ luce: db.luce }, { updatedAt: new Date().toISOString() });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return send(res, 204, '');
  }

  const u = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const p = u.pathname;

  try {
    if (p === '/api/health' && req.method === 'GET') {
      return send(res, 200, { ok: true, service: 'lumina-names', time: new Date().toISOString() });
    }

    if (p === '/api/names' && req.method === 'GET') {
      const db = loadNames();
      return send(res, 200, { count: Object.keys(db).length });
    }

    if (p === '/api/names' && req.method === 'POST') {
      const raw = await readBody(req);
      let body = {};
      try { body = JSON.parse(raw || '{}'); } catch { return send(res, 400, { ok: false, error: 'bad_json' }); }
      const displayName = String(body.displayName || body.name || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      const key = norm(body.key || displayName);
      if (key.length < 2) return send(res, 400, { ok: false, error: 'too_short' });
      if (RESERVED.has(key)) return send(res, 409, { ok: false, error: 'reserved' });
      const db = loadNames();
      if (db[key]) return send(res, 409, { ok: false, error: 'taken' });
      db[key] = { displayName: displayName || key, createdAt: new Date().toISOString() };
      saveNames(db);
      return send(res, 201, { ok: true, key, displayName: db[key].displayName });
    }

    const m = p.match(/^\/api\/names\/([^/]+)$/);
    if (m) {
      const key = norm(decodeURIComponent(m[1]));
      if (!key) return send(res, 400, { ok: false, error: 'empty' });
      if (req.method === 'GET') {
        const db = loadNames();
        const row = db[key];
        if (!row) return send(res, 200, { exists: false });
        return send(res, 200, { exists: true, displayName: row.displayName || key });
      }
      if (req.method === 'DELETE') {
        const db = loadNames();
        if (!db[key]) return send(res, 200, { ok: true, freed: false });
        delete db[key];
        saveNames(db);
        return send(res, 200, { ok: true, freed: true });
      }
    }

    
    if (p === '/api/presence' && req.method === 'GET') {
      return send(res, 200, presenceStats(loadPresence()));
    }
    if (p === '/api/presence' && req.method === 'POST') {
      const raw = await readBody(req);
      let body = {};
      try { body = JSON.parse(raw || '{}'); } catch { return send(res, 400, { ok: false, error: 'bad_json' }); }
      const id = String(body.id || body.clientId || '').slice(0, 80);
      if (!id) return send(res, 400, { ok: false, error: 'missing_id' });
      const s = presenceTouch(id, body.name || '');
      return send(res, 200, Object.assign({ ok: true }, s));
    }

    if (p === '/api/luce' && req.method === 'GET') {
      return send(res, 200, luceTotal());
    }
    if (p === '/api/luce' && req.method === 'POST') {
      const raw = await readBody(req);
      let body = {};
      try { body = JSON.parse(raw || '{}'); } catch { return send(res, 400, { ok: false, error: 'bad_json' }); }
      const delta = Number(body.delta || body.luce || 0) || 0;
      const id = String(body.id || body.clientId || '').slice(0, 80);
      const s = luceAdd(delta, id);
      return send(res, 200, Object.assign({ ok: true }, s));
    }

    if (p.startsWith('/api')) {
      return send(res, 404, { error: 'not_found' });
    }

    return serveStatic(req, res, p);
  } catch (e) {
    console.error(e);
    return send(res, 500, { ok: false, error: 'server' });
  }
});

ensureData();
server.listen(PORT, () => {
  console.log(`Lumina names API  →  http://localhost:${PORT}`);
  console.log(`  POST   /api/names`);
  console.log(`  GET    /api/names/:key`);
  console.log(`  DELETE /api/names/:key`);
  console.log(`  static ${PUBLIC_DIR}`);
});

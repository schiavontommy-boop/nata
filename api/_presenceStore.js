const { getPrefs, updatePrefs } = require('./_kv');

const KEY = 'lumina:presence';
const ONLINE_MS = 5 * 60 * 1000; // 5 minuti = online

async function load() {
  const prefs = await getPrefs(KEY);
  return prefs && typeof prefs === 'object' ? prefs : {};
}

async function save(db) {
  return updatePrefs(db || {}, KEY);
}

function statsFrom(db, now) {
  now = now || Date.now();
  let total = 0;
  let online = 0;
  for (const k of Object.keys(db || {})) {
    total++;
    if ((db[k].last || 0) >= now - ONLINE_MS) online++;
  }
  return { total, online, updatedAt: new Date(now).toISOString() };
}

async function stats() {
  return statsFrom(await load(), Date.now());
}

/** Registra accesso/heartbeat. id = client id stabile */
async function touch(id, meta) {
  const key = String(id || '').slice(0, 80);
  if (!key) return stats();
  const db = await load();
  const now = Date.now();
  const prev = db[key] || {};
  db[key] = {
    first: prev.first || now,
    last: now,
    name: (meta && meta.name) || prev.name || '',
    hits: (prev.hits || 0) + 1
  };
  // pulizia: offline da > 30 giorni
  const cutoff = now - 30 * 24 * 60 * 60 * 1000;
  for (const k of Object.keys(db)) {
    if ((db[k].last || 0) < cutoff) delete db[k];
  }
  await save(db);
  return statsFrom(db, now);
}

module.exports = { touch, stats, ONLINE_MS };

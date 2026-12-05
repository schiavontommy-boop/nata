/**
 * Vercel KV helper (con fallback memoria/file se KV non è configurato).
 *
 * Richiede su Vercel le env:
 *   KV_REST_API_URL
 *   KV_REST_API_TOKEN
 * (le crea la dashboard quando colleghi un store KV al progetto)
 *
 * Uso:
 *   const prefs = await getPrefs();
 *   await updatePrefs(prefs);
 */
const fs = require('fs');
const path = require('path');

let kv = null;
try {
  // Disponibile solo se @vercel/kv è installato e le env KV_* sono settate
  kv = require('@vercel/kv').kv;
} catch (_) {
  kv = null;
}

const MEM = (global.__luminaKvMem = global.__luminaKvMem || {});
const FILE = path.join('/tmp', 'lumina-kv-fallback.json');

function fileLoad() {
  try {
    if (fs.existsSync(FILE)) return JSON.parse(fs.readFileSync(FILE, 'utf8') || '{}');
  } catch (_) {}
  return { ...MEM };
}

function fileSave(all) {
  Object.assign(MEM, all);
  try {
    fs.writeFileSync(FILE, JSON.stringify(all), 'utf8');
  } catch (_) {}
}

function hasKv() {
  return !!(kv && process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

/** Legge un oggetto JSON dalla chiave KV (default {}) */
async function getPrefs(key = 'prefs') {
  if (hasKv()) {
    try {
      const prefs = await kv.get(key);
      return prefs || {};
    } catch (e) {
      console.error('kv.get failed', e);
      return {};
    }
  }
  const all = fileLoad();
  return all[key] || {};
}

/** Scrive un oggetto JSON sulla chiave KV */
async function updatePrefs(prefs, key = 'prefs') {
  if (hasKv()) {
    return kv.set(key, prefs);
  }
  const all = fileLoad();
  all[key] = prefs;
  fileSave(all);
  return 'OK';
}

module.exports = { getPrefs, updatePrefs, hasKv };

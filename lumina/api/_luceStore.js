const { getPrefs, updatePrefs } = require('./_kv');

const KEY = 'lumina:luce';

async function load() {
  const prefs = await getPrefs(KEY);
  if (prefs && typeof prefs === 'object' && typeof prefs.luce === 'number') {
    return { luce: Math.max(0, prefs.luce | 0) };
  }
  // legacy: se era salvato come numero grezzo
  if (typeof prefs === 'number') return { luce: Math.max(0, prefs | 0) };
  return { luce: 0 };
}

async function save(obj) {
  return updatePrefs(obj || { luce: 0 }, KEY);
}

/** Restituisce il totale Luce della community */
async function total() {
  const db = await load();
  return { luce: db.luce | 0, updatedAt: new Date().toISOString() };
}

/**
 * Aggiunge delta Luce (delta >= 0) e restituisce il nuovo totale.
 * id è opzionale (per eventuale rate-limit futuro).
 */
async function add(delta, meta) {
  const d = Math.max(0, Math.min(5000, Math.floor(Number(delta) || 0)));
  const db = await load();
  db.luce = Math.max(0, (db.luce | 0) + d);
  if (meta && meta.id) {
    // traccia leggera per debug (non usata per autorizzazione)
    db.lastId = String(meta.id).slice(0, 80);
    db.lastAt = Date.now();
  }
  await save(db);
  return { luce: db.luce, updatedAt: new Date().toISOString() };
}

module.exports = { total, add };

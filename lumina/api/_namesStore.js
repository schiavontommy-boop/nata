const { getPrefs, updatePrefs } = require('./_kv');

const RESERVED = new Set([
  'lumina', 'admin', 'amministratore', 'creatore', 'moderatore',
  'natale', 'babbo natale', 'santa claus', 'babbo', 'santa'
]);

const KEY = 'lumina:names';

function norm(t) {
  return String(t || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

async function load() {
  const prefs = await getPrefs(KEY);
  return prefs && typeof prefs === 'object' ? prefs : {};
}

async function save(db) {
  return updatePrefs(db || {}, KEY);
}

module.exports = { RESERVED, norm, load, save };

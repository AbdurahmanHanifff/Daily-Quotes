/* Pure logic, shared by the app and the unit tests. */
(function (root) {
function shuffle(a, seed) {
  a = a.slice(); let s = seed >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(s / 4294967296 * (i + 1)); [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const dayNumber = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const poolFor = (quotes, theme) => theme ? quotes.filter(q => q.theme === theme) : quotes.slice();
/* Weighted shuffle (Efraimidis-Spirakis): heavier items tend to come earlier. Deterministic for a given seed. */
function weightedShuffle(a, seed, weight) {
  let s = seed >>> 0;
  return a.map(q => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return [-Math.log((s + 1) / 4294967297) / weight(q), q]; })
    .sort((x, y) => x[0] - y[0]).map(x => x[1]);
}
/* How many saves each theme has. The app freezes this once a day so the feed does not reorder while you scroll. */
function affinity(themes) {
  const w = {}; for (const b of themes) if (b && b !== 'yours') w[b] = (w[b] || 0) + 1; return w;
}
const weightFn = aff => { const total = Object.values(aff || {}).reduce((a, b) => a + b, 0); return q => total ? 1 + 3 * ((aff[q.theme] || 0) / total) : 1; };
/* Today's quote first, then the rest in an order that changes daily. No repeat of a daily quote until the pool is used up. */
function forYou(pool, seed, day, aff) {
  if (!pool.length) return [];
  const order = shuffle(pool, seed), today = order[day % order.length], rest = pool.filter(q => q !== today);
  return [today, ...(aff && Object.keys(aff).length ? weightedShuffle(rest, seed + day, weightFn(aff)) : shuffle(rest, seed + day))];
}
/* An endless feed: round 1 is forYou, then fresh orders of the whole pool. A longer feed always starts with the shorter one. */
function feedRounds(pool, seed, day, rounds, aff) {
  let out = forYou(pool, seed, day, aff);
  for (let r = 1; r < rounds && pool.length; r++) {
    const next = weightedShuffle(pool, seed + day * 7919 + r * 104729, weightFn(aff));
    if (next.length > 1 && next[0] === out[out.length - 1]) next.push(next.shift());
    out = out.concat(next);
  }
  return out;
}
/* How long to show a quote in autoplay, in milliseconds. */
function readMs(text, voice) {
  const words = (String(text).match(/\S+/g) || []).length;
  return voice ? Math.min(45000, 2500 + words * 430) : Math.min(24000, Math.max(5000, 3500 + words * 380));
}
function nextStreak(s, day) {
  if (s && s.last === day) return s;
  if (s && s.last > day) return s;
  const count = s && s.last === day - 1 ? s.count + 1 : 1;
  return { last: day, count, best: Math.max(count, (s && s.best) || 0) };
}
function search(list, term, theme) {
  const t = (term || '').trim().toLowerCase();
  return list.filter(q => (!theme || q.theme === theme) &&
    (!t || [q.text, q.by, q.src, q.theme === 'yours' ? 'written by you' : q.theme].join(' ').toLowerCase().includes(t)));
}
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(id) && !(id in Object.prototype);
function cleanWritten(w) {
  if (!w || !validId(w.id) || !w.id.startsWith('w_') || !str(w.text, 600).trim()) return null;
  return { id: w.id, text: str(w.text, 600), by: str(w.by, 80) || 'You', theme: 'yours', src: '', created: Number(w.created) || 0 };
}
/* A backup file is untrusted input: copy across only known, well-formed fields. */
function parseBackup(text) {
  let b; try { b = JSON.parse(text); } catch (e) { throw new Error('This file is not a quote backup.'); }
  if (!b || b.app !== 'daily-quote-feed') throw new Error('This file is not a quote backup.');
  const out = { saved: {}, written: {} };
  for (const [id, at] of Object.entries(b.saved || {})) if (validId(id)) out.saved[id] = Number(at) || 0;
  for (const w of Object.values(b.written || {})) { const c = cleanWritten(w); if (c) out.written[c.id] = c; }
  return out;
}
/* Quote data fetched over the internet is untrusted: copy across only well-formed fields and require a real source. */
const SRC = /^(Quran \d{1,3}:\d{1,3}(-\d{1,3})?|(Sahih al-Bukhari|Sahih Muslim|Sunan Abi Dawud|Jami at-Tirmidhi|Sunan Ibn Majah|Sunan an-Nasai|Muwatta Malik) \d{1,5}[a-z]?)$/;
function validateData(d) {
  const bad = m => { throw new Error('Quote data rejected: ' + m); };
  if (!d || !Number.isSafeInteger(d.rev) || !Array.isArray(d.quotes) || !Array.isArray(d.themes)) bad('shape');
  if (d.themes.length < 1 || d.themes.length > 30 || d.themes.some(t => typeof t !== 'string' || !t || t.length > 30 || t === 'yours')) bad('themes');
  if (d.quotes.length < 1 || d.quotes.length > 2000) bad('count');
  const seen = new Set(), quotes = d.quotes.map(q => {
    if (!q || !validId(q.id) || q.id.startsWith('w_') || seen.has(q.id)) bad('id');
    seen.add(q.id);
    if (q.type !== 'quran' && q.type !== 'hadith') bad('type ' + q.id);
    if (typeof q.text !== 'string' || !q.text.trim() || q.text.length > 900) bad('text ' + q.id);
    if (typeof q.src !== 'string' || !SRC.test(q.src)) bad('source ' + q.id);
    if (!d.themes.includes(q.theme)) bad('theme ' + q.id);
    if (q.type === 'hadith' && q.grade !== 'Sahih' && q.grade !== 'Hasan') bad('grade ' + q.id);
    return { id: q.id, type: q.type, text: q.text, by: str(q.by, 80) || (q.type === 'quran' ? 'Quran' : 'Prophet Muhammad ﷺ'), src: q.src, narrator: str(q.narrator, 80), grade: q.type === 'hadith' ? q.grade : '', translation: str(q.translation, 40), excerpt: !!q.excerpt, theme: q.theme };
  });
  return { rev: d.rev, themes: d.themes.slice(), quotes };
}
const core = { validateData,  shuffle, weightedShuffle, affinity, feedRounds, readMs, dayNumber, poolFor, forYou, nextStreak, search, cleanWritten, parseBackup };
if (typeof module !== 'undefined') module.exports = core; else root.Core = core;
})(this);

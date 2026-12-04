const test = require('node:test'), assert = require('node:assert');
const C = require('../src/core.js'), D = require('../data/quotes.json');
const QUOTES = C.validateData(D).quotes, THEMES = D.themes;

test('the library is Quran and graded hadith only, each with a citation', () => {
  assert.ok(QUOTES.length >= 60);
  for (const q of QUOTES) {
    assert.ok(q.text && q.by && q.src, q.id);
    if (q.type === 'quran') assert.match(q.src, /^Quran \d+:\d+/);
    else { assert.ok(['Sahih', 'Hasan'].includes(q.grade), q.id); assert.match(q.src, /^(Sahih al-Bukhari|Sahih Muslim|Sunan Abi Dawud) \d+/); assert.ok(q.narrator, q.id); }
  }
  assert.ok(QUOTES.some(q => q.type === 'quran') && QUOTES.some(q => q.type === 'hadith'));
});
test('every theme has several quotes and ids are unique', () => {
  assert.strictEqual(new Set(QUOTES.map(q => q.id)).size, QUOTES.length);
  for (const t of THEMES) assert.ok(C.poolFor(QUOTES, t).length >= 3, t);
});
test('daily quote is stable within a day and does not repeat until all are used', () => {
  const pool = C.poolFor(QUOTES, '');
  assert.strictEqual(C.forYou(pool, 7, 100)[0].id, C.forYou(pool, 7, 100)[0].id);
  assert.strictEqual(new Set(pool.map((_, i) => C.forYou(pool, 7, 100 + i)[0].id)).size, pool.length);
});
test('a theme feed holds only that theme, once each', () => {
  const pool = C.poolFor(QUOTES, 'Patience'), feed = C.forYou(pool, 1, 2);
  assert.strictEqual(new Set(feed).size, pool.length);
  assert.ok(feed.every(q => q.theme === 'Patience'));
  assert.deepStrictEqual(C.forYou([], 1, 2), []);
});
test('streak', () => {
  let s = C.nextStreak(null, 10); assert.strictEqual(s.count, 1);
  assert.strictEqual(C.nextStreak(s, 10), s);
  s = C.nextStreak(s, 11); assert.strictEqual(s.count, 2);
  s = C.nextStreak(s, 14); assert.deepStrictEqual([s.count, s.best], [1, 2]);
  assert.strictEqual(C.nextStreak(s, 13), s);
});
test('calendar day number ignores the time of day', () => {
  assert.strictEqual(C.dayNumber(new Date(2026, 10, 26, 0, 1)), C.dayNumber(new Date(2026, 10, 26, 23, 59)));
  assert.strictEqual(C.dayNumber(new Date(2026, 10, 27)) - C.dayNumber(new Date(2026, 10, 26)), 1);
});
test('backup restore rejects junk and unsafe fields', () => {
  assert.throws(() => C.parseBackup('nope')); assert.throws(() => C.parseBackup('{"app":"other"}')); assert.throws(() => C.parseBackup('null'));
  const r = C.parseBackup(JSON.stringify({ app: 'daily-quote-feed', saved: { 'h-muslim-2664': 5, '../x': 1, constructor: 1 }, written: {
    a: { id: 'w_ok', text: 'x'.repeat(900), theme: 'Hope', extra: 1 }, b: { id: 'profile', text: 'no' }, c: { id: 'w_blank', text: '  ' } } }));
  assert.deepStrictEqual(Object.keys(r.saved), ['h-muslim-2664']);
  assert.deepStrictEqual(Object.keys(r.written), ['w_ok']);
  assert.strictEqual(r.written.w_ok.text.length, 600); assert.strictEqual(r.written.w_ok.theme, 'yours'); assert.ok(!('extra' in r.written.w_ok));
});
test('endless feed: every round holds each quote once, earlier feeds are prefixes, no back-to-back repeats', () => {
  const pool = C.poolFor(QUOTES, 'Kindness'), f3 = C.feedRounds(pool, 9, 50, 3), f2 = C.feedRounds(pool, 9, 50, 2);
  assert.strictEqual(f3.length, pool.length * 3);
  assert.deepStrictEqual(f3.slice(0, f2.length), f2);
  for (let r = 0; r < 3; r++) assert.strictEqual(new Set(f3.slice(r * pool.length, (r + 1) * pool.length)).size, pool.length);
  for (let i = 1; i < f3.length; i++) assert.notStrictEqual(f3[i], f3[i - 1]);
  assert.strictEqual(f3[0], C.forYou(pool, 9, 50)[0]);
  assert.deepStrictEqual(C.feedRounds([], 1, 1, 3), []);
});
test('saving a theme moves it earlier in the feed, on average', () => {
  const pool = C.poolFor(QUOTES, ''), avg = aff => {
    let sum = 0, n = 0; for (let seed = 1; seed <= 200; seed++) C.feedRounds(pool, seed, 40, 2, aff).slice(1, pool.length).forEach((q, i) => { if (q.theme === 'Hope') { sum += i; n++; } });
    return sum / n; };
  assert.ok(avg({ Hope: 5 }) < avg({}) - 1.5);
  assert.deepStrictEqual(C.affinity(['Hope', 'Hope', 'yours', undefined, 'Effort']), { Hope: 2, Effort: 1 });
});
test('autoplay time grows with length and has limits', () => {
  assert.strictEqual(C.readMs('Hi'), 5000);
  assert.ok(C.readMs('word '.repeat(30)) > C.readMs('word '.repeat(10)));
  assert.strictEqual(C.readMs('word '.repeat(500)), 24000);
});
test('downloaded quote data is checked before it is used', () => {
  const ok = JSON.parse(JSON.stringify(D)); assert.strictEqual(C.validateData(ok).quotes.length, D.quotes.length);
  const mut = f => { const d = JSON.parse(JSON.stringify(D)); f(d); return () => C.validateData(d); };
  assert.throws(mut(d => d.quotes[0].src = 'Some website'));
  assert.throws(mut(d => d.quotes[0].theme = 'Other'));
  assert.throws(mut(d => d.quotes[0].id = '../x'));
  assert.throws(mut(d => d.quotes[1].id = d.quotes[0].id));
  assert.throws(mut(d => d.quotes.find(q => q.type === 'hadith').grade = 'Daif'));
  assert.throws(mut(d => d.rev = 'x')); assert.throws(() => C.validateData(null));
  const d = JSON.parse(JSON.stringify(D)); d.quotes[0].evil = '<img onerror=1>'; assert.ok(!('evil' in C.validateData(d).quotes[0]));
});
test('search covers text, author, source and theme', () => {
  const l = [{ text: 'First of mine', by: 'You', src: '', theme: 'yours' }, { text: 'Ease', by: 'Quran', src: 'Quran 94:6', theme: 'Hope' }];
  assert.strictEqual(C.search(l, 'first', '').length, 1); assert.strictEqual(C.search(l, 'quran 94', '').length, 1);
  assert.strictEqual(C.search(l, 'hope', '').length, 1); assert.strictEqual(C.search(l, '', 'Hope').length, 1);
});

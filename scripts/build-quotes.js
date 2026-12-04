/* Builds data/quotes.json from the Quran and hadith data in a checkout of hidaya-toolkit (its public/ folder).
   Every quote is checked mechanically:
   - Quran: text is copied from the Pickthall verses, never typed by hand. Excerpts must be exact pieces of those verses.
   - Hadith: the quote must be an exact piece of the HadeethEnc English text, and the cited collection and number must be
     a book entry whose Arabic text matches that hadith's Arabic.
   Usage: node scripts/build-quotes.js path/to/hidaya-toolkit/public */
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.resolve(process.argv[2] || '');
const load = (file, name) => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(dir, file), 'utf8'), { window: w }); return w[name]; };
const flat = s => s.replace(/\s+/g, ' ').trim();
const normAr = s => s.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي ]/g, ' ').replace(/\s+/g, ' ').trim();
const bigrams = t => { const o = new Set(), a = t.split(' '); for (let i = 0; i < a.length - 1; i++) o.add(a[i] + ' ' + a[i + 1]); return o; };

const THEMES = ['Hope', 'Patience', 'Trust in Allah', 'Effort', 'Gratitude', 'Knowledge', 'Character', 'Kindness', 'Time & purpose'];
/* [surah, first verse, last verse, theme, excerpt (exact piece of the verses; omit for the whole text)] */
const QURAN = [
  [94, 5, 6, 'Hope'], [94, 7, 8, 'Effort'], [93, 3, 5, 'Hope'], [39, 53, 53, 'Hope'], [3, 139, 139, 'Hope'],
  [12, 87, 87, 'Hope', "despair not of the Spirit of Allah. Lo! none despaireth of the Spirit of Allah save disbelieving folk"],
  [65, 7, 7, 'Hope', 'Allah will vouchsafe, after hardship, ease'],
  [2, 216, 216, 'Hope', 'it may happen that ye hate a thing which is good for you, and it may happen that ye love a thing which is bad for you. Allah knoweth, ye know not'],
  [2, 153, 153, 'Patience'], [3, 200, 200, 'Patience'], [11, 115, 115, 'Patience'], [42, 43, 43, 'Patience'],
  [2, 286, 286, 'Patience', 'Allah tasketh not a soul beyond its scope'],
  [39, 10, 10, 'Patience', 'Verily the steadfast will be paid their wages without stint'],
  [31, 17, 17, 'Patience', 'persevere whatever may befall thee'],
  [13, 28, 28, 'Trust in Allah', 'Verily in the remembrance of Allah do hearts find rest'],
  [16, 128, 128, 'Trust in Allah'], [9, 51, 51, 'Trust in Allah'],
  [2, 186, 186, 'Trust in Allah', 'And when My servants question thee concerning Me, then surely I am nigh. I answer the prayer of the suppliant when he crieth unto Me.'],
  [3, 173, 173, 'Trust in Allah', 'Allah is Sufficient for us! Most Excellent is He in Whom we trust'],
  [3, 159, 159, 'Trust in Allah', 'And when thou art resolved, then put thy trust in Allah'],
  [64, 11, 11, 'Trust in Allah', "No calamity befalleth save by Allah's leave. And whosoever believeth in Allah, He guideth his heart."],
  [65, 3, 3, 'Trust in Allah', 'And whosoever putteth his trust in Allah, He will suffice him.'],
  [29, 69, 69, 'Effort'], [53, 39, 39, 'Effort'], [18, 30, 30, 'Effort'], [16, 97, 97, 'Effort'],
  [2, 148, 148, 'Effort', 'vie with one another in good works'],
  [13, 11, 11, 'Effort', 'Lo! Allah changeth not the condition of a folk until they (first) change that which is in their hearts'],
  [2, 152, 152, 'Gratitude'], [14, 7, 7, 'Gratitude', 'If ye give thanks, I will give you more'],
  [20, 114, 114, 'Knowledge', 'My Lord! Increase me in knowledge'],
  [49, 13, 13, 'Character', 'Lo! the noblest of you, in the sight of Allah, is the best in conduct'],
  [3, 134, 134, 'Character', 'those who control their wrath and are forgiving toward mankind; Allah loveth the good'],
  [25, 63, 63, 'Character'],
  [41, 34, 34, 'Kindness'], [7, 199, 199, 'Kindness'],
  [28, 77, 77, 'Kindness', 'be thou kind even as Allah hath been kind to thee'],
  [16, 90, 90, 'Kindness', 'Lo! Allah enjoineth justice and kindness, and giving to kinsfolk'],
  [24, 22, 22, 'Kindness', 'Let them forgive and show indulgence. Yearn ye not that Allah may forgive you?'],
  [103, 1, 3, 'Time & purpose']
];
/* [HadeethEnc id, book, number in that book, theme, excerpt (omit to use the Prophet's quoted words)] */
const HADITH = [
  ['5493', 'muslim', '2664', 'Effort', 'The strong believer is better and dearer to Allah than the weak believer, and there is good in both. Adhere to whatever brings you benefit, seek the help of Allah, and do not feel helpless.'],
  ['3298', 'muslim', '2999', 'Patience'], ['3701', 'bukhari', '5641', 'Patience'],
  ['4967', 'bukhari', '1469', 'Patience', 'whoever tries to be patient, Allah will make him patient. No one is granted a gift better and ampler than patience.'],
  ['5351', 'bukhari', '6114', 'Character'], ['5803', 'bukhari', '3559', 'Character'], ['4308', 'muslim', '2553a', 'Character'],
  ['3716', 'bukhari', '2076', 'Character'], ['3578', 'bukhari', '3282', 'Character'],
  ['5437', 'bukhari', '6018', 'Character', 'Whoever believes in Allah and the Last Day should say what is good or keep silent.', 'فليقل خيرا او ليصمت'],
  ['5348', 'muslim', '2626', 'Kindness'], ['4717', 'bukhari', '13', 'Kindness'], ['4939', 'muslim', '2592a', 'Kindness'],
  ['5797', 'muslim', '2593', 'Kindness'], ['5512', 'muslim', '2588', 'Kindness'], ['5439', 'muslim', '2319a', 'Kindness'],
  ['66272', 'muslim', '2599', 'Kindness'], ['3135', 'bukhari', '5353', 'Kindness'], ['6103', 'bukhari', '5373', 'Kindness'],
  ['6460', 'bukhari', '55', 'Kindness'], ['4195', 'muslim', '1563a', 'Kindness'],
  ['5913', 'bukhari', '5027', 'Knowledge'], ['65566', 'muslim', '1631', 'Knowledge'],
  ['5518', 'bukhari', '71', 'Knowledge', 'When Allah intends good for someone, He grants him the understanding of the religion.'],
  ['3599', 'bukhari', '1429', 'Effort'], ['65018', 'muslim', '38', 'Effort'],
  ['10411', 'muslim', '785a', 'Effort', 'Do what you are capable of doing (regularly). By Allah, Allah never grows weary (of giving rewards) until you grow weary (of doing good deeds).'],
  ['3852', 'bukhari', '6446', 'Gratitude'], ['5814', 'muslim', '1054', 'Gratitude'], ['66255', 'abudawud', '4811', 'Gratitude'],
  ['4809', 'muslim', '2702b', 'Hope'], ['4704', 'bukhari', '6416', 'Time & purpose'], ['5449', 'bukhari', '6412', 'Time & purpose']
];
const BOOKS = { bukhari: 'Sahih al-Bukhari', muslim: 'Sahih Muslim', abudawud: 'Sunan Abi Dawud' };

const problems = [], out = [];
const bad = (m) => { problems.push(m); console.error('PROBLEM:', m); };

const Q = load('quran.js', 'QURAN');
for (const [s, a, b, theme, excerpt] of QURAN) {
  const verses = []; for (let v = a; v <= b; v++) { const row = Q[s - 1] && Q[s - 1].v[v - 1]; if (!row) bad(`Quran ${s}:${v} not found`); else verses.push(flat(row[1])); }
  const whole = verses.join('\n'); let text = whole;
  if (excerpt) { if (!flat(whole).includes(flat(excerpt))) bad(`Quran ${s}:${a} excerpt is not in the verse`); text = excerpt; }
  const ref = `${s}:${a}` + (b > a ? `-${b}` : '');
  out.push({ id: `q${s}-${a}${b > a ? '-' + b : ''}`, type: 'quran', text, by: 'Quran', src: `Quran ${ref}`, translation: 'Pickthall', excerpt: !!excerpt, theme });
}

const HE = load('hadith.js', 'HADITH'); const F = HE.fields, he = {};
for (const r of HE.rows) he[r[0]] = Object.fromEntries(F.map((k, i) => [k, r[i]]));
const books = {};
for (const k of Object.keys(BOOKS)) { const B = load(`books/${k}.js`, 'HB_' + k); books[k] = new Map(B.rows.map(r => [r[0], r])); }
for (const [id, book, num, theme, excerpt, arPhrase] of HADITH) {
  const h = he[id]; if (!h) { bad(`HadeethEnc ${id} missing`); continue; }
  const row = books[book].get(num); if (!row) { bad(`${BOOKS[book]} ${num} missing`); continue; }
  const aH = normAr(h.arabic), aB = normAr(row[2]); let how = 'full';
  if (!aB.includes(aH)) { const q = bigrams(aH), r = bigrams(aB); let c = 0; for (const x of q) if (r.has(x)) c++; const sc = c / q.size; how = 'overlap ' + sc.toFixed(2); if (arPhrase ? !aB.includes(normAr(arPhrase)) : sc < 0.75) bad(`${BOOKS[book]} ${num} does not match HadeethEnc ${id} (${sc.toFixed(2)})`); }
  if (!/Authentic|Sahih|Hasan|Good/i.test(h.grade)) bad(`HadeethEnc ${id} grade ${h.grade}`);
  let text = excerpt; const body = flat(h.text);
  if (!text) { const m = h.text.match(/"([^"]{20,400})"/); if (!m) { bad(`no quoted words in ${id}`); continue; } text = flat(m[1]); }
  if (!body.includes(flat(text))) bad(`HadeethEnc ${id} quote is not in the text`);
  const who = (h.text.match(/^(.*?) \(may Allah/) || [])[1];
  if (!who) bad(`no narrator in ${id}`);
  const whole = !excerpt && flat(text).length >= 0.9 * flat((h.text.match(/"([^"]+)"/) || [, ''])[1]).length;
  text = text[0].toUpperCase() + text.slice(1); out.push({ id: `h-${book}-${num}`, type: 'hadith', text, by: 'Prophet Muhammad ﷺ', src: `${BOOKS[book]} ${num}`, narrator: who, grade: /Hasan|Good/i.test(h.grade) && !/Authentic|Sahih/i.test(h.grade) ? 'Hasan' : 'Sahih', translation: 'HadeethEnc.com', excerpt: !whole, theme });
  console.log(`ok ${BOOKS[book]} ${num} <- HadeethEnc ${id} (${how})`);
}
if (new Set(out.map(q => q.id)).size !== out.length) bad('duplicate ids');
if (problems.length) { console.error(problems.length + ' problems. Nothing written.'); process.exit(1); }
const prev = fs.existsSync(path.join(__dirname, '../data/quotes.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, '../data/quotes.json'), 'utf8')) : { rev: 0 };
const rev = Math.max(prev.rev + 1, Number(new Date().toISOString().slice(0, 10).replace(/-/g, '')) * 100);
fs.writeFileSync(path.join(__dirname, '../data/quotes.json'), JSON.stringify({ rev, themes: THEMES, quotes: out }, null, 1) + '\n');
console.log(`Wrote ${out.length} quotes (${out.filter(q => q.type === 'quran').length} Quran, ${out.filter(q => q.type === 'hadith').length} hadith), rev ${rev}`);

/* Browser test of the built web app. Needs Playwright with Chromium. */
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs');
const server = require('../scripts/serve.js');
(async () => {
  await new Promise(r => server.listen(0, r));
  const url = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, acceptDownloads: true });
  await ctx.route(/raw\.githubusercontent\.com|api\.github\.com/, r => r.abort());
  const p = await ctx.newPage(), errors = [];
  const DATA = JSON.parse(fs.readFileSync(__dirname + '/../data/quotes.json', 'utf8')), N = DATA.quotes.length;
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const wait = (ms = 500) => p.waitForTimeout(ms), text = s => p.textContent(s);
  const shot = n => process.env.SHOTS && p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' });
  let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('ok -', m); };

  await p.goto(url); await wait(900);
  ok(!(await p.isVisible('#settings')) && await p.locator('#picker').count() === 0, 'opens straight to the feed with no belief picker');
  ok(await text('#count') === 'Quote 1' && await p.locator('.card[data-id]').count() === N, 'feed holds the whole Islamic library');
  ok(await p.locator('#chips button').count() === DATA.themes.length + 1, 'theme chips are offered');
  ok((await text('.card .tag')).startsWith("Today's quote"), 'first card is the daily quote');
  const daily = await p.getAttribute('.card', 'data-id'); await shot('feed');
  await p.keyboard.press('ArrowDown'); await wait(800); await p.keyboard.press('ArrowDown'); await wait(800);
  await p.locator('.card').nth(2).locator('[data-a=save]').click(); await wait(1200);
  await p.reload(); await wait(900);
  ok(await text('#count') === 'Quote 3', 'reload resumes place');
  ok(await p.getAttribute('.card', 'data-id') === daily, 'daily quote is unchanged the same day');

  for (const t of ['First of mine', 'Second thought']) { await p.click('#write'); await p.fill('#qText', t); await p.click('#form .primary'); await wait(); }
  ok(await text('[data-tab=written]') === 'Written 2', 'two quotes written');
  await p.fill('#search', 'first'); await wait(); ok(await text('#count') === '1 of 1', 'search filters written quotes'); await p.fill('#search', '');
  await p.click('#write'); await p.fill('#qText', 'unfinished'); await p.click('#cancel'); await p.click('#write');
  ok(await p.inputValue('#qText') === 'unfinished', 'unsent draft is kept'); await p.fill('#qText', ''); await p.click('#cancel');
  await wait(); await p.locator('.card').first().locator('[data-a=save]').click();
  await p.click('#write'); await p.fill('#qText', '<img src=x onerror="window.pwned=1">'); await p.click('#form .primary'); await wait();
  ok(!(await p.evaluate(() => window.pwned)), 'typed markup stays plain text');
  const del = p.locator('.card').first().locator('[data-a=del]'); await del.click(); await del.click(); await wait();
  ok(await text('[data-tab=written]') === 'Written 2', 'delete needs two taps and works');

  await p.click('[data-tab=fy]'); await wait(600);
  const savedBefore = await text('[data-tab=saved]'), card2 = p.locator('.card[data-id]').nth(2);
  await card2.dblclick({ position: { x: 120, y: 300 } }); await wait(200);
  ok(await p.locator('.heart').count() === 1 && await text('[data-tab=saved]') === savedBefore, 'double-tap shows a heart and never un-saves');
  await p.locator('.card[data-id]').nth(1).dblclick({ position: { x: 120, y: 300 } }); await wait(300);
  ok(await text('[data-tab=saved]') !== savedBefore, 'double-tap saves an unsaved quote');
  await p.locator('.card[data-id]').nth(1).locator('[data-a=save]').click();
  ok(await text('[data-tab=saved]') === savedBefore, 'heart button removes the save');
  await wait(900); ok(await p.locator('.heart').count() === 0, 'heart clears itself');
  const place = await text('#count');
  await p.click('[data-tab=saved]'); await wait(); ok(await p.locator('#chips button').count() >= 3, 'saved can be filtered by theme'); await shot('saved');
  await p.locator('#chips button', { hasText: 'Written by you' }).click(); await wait(); ok(await text('#count') === '1 of 1', 'filter chip narrows saved');
  await p.click('[data-tab=fy]'); await wait(); ok(await text('#count') === place, 'For You keeps its place across tabs');

  let [dl] = await Promise.all([p.waitForEvent('download'), p.locator('.card').nth(2).locator('[data-a=share]').click()]);
  const png = fs.readFileSync(await dl.path()); ok(png.readUInt32BE(16) === 1080 && png.readUInt32BE(20) === 1920, 'quote image is 1080x1920'); if (process.env.SHOTS) fs.writeFileSync(process.env.SHOTS + '/image.png', png);

  await p.click('#menu'); await shot('settings');
  [dl] = await Promise.all([p.waitForEvent('download'), p.click('#export')]);
  const backup = fs.readFileSync(await dl.path(), 'utf8'); ok(Object.keys(JSON.parse(backup).written).length === 2, 'backup has written quotes');
  await p.selectOption('#size', '1.18'); ok(await p.evaluate(() => document.documentElement.style.getPropertyValue('--scale')) === '1.18', 'text size applies');
  await p.click('#erase'); await p.click('#erase'); await wait();
  ok(await text('[data-tab=written]') === 'Written 0' && await text('[data-tab=saved]') === 'Saved 0', 'erase clears everything'); await p.click('#menu');
  await p.setInputFiles('#import', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(backup) }); await wait();
  ok(await text('[data-tab=written]') === 'Written 2', 'restore brings quotes back');
  await p.setInputFiles('#import', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('junk') }); await wait(200);
  ok((await text('#toast')).includes('not a quote backup'), 'bad backup is refused'); await p.click('#close');

  await p.click('[data-tab=fy]'); await wait(500);
  const per = await p.locator('.card[data-id]').count();
  await p.evaluate(i => { const f = document.querySelector('#feed'); f.scrollTop = i * f.clientHeight; }, per - 1); await wait(500);
  ok(await p.locator('.card[data-id]').count() === per * 2 && await text('#count') === 'Quote ' + per, 'feed never ends: another round is added');
  await p.evaluate(i => { const f = document.querySelector('#feed'); f.scrollTop = i * f.clientHeight; }, per); await wait(400);
  ok((await text('.card.active .tag')).includes('round 2'), 'second round is labelled');
  await p.evaluate(i => { const f = document.querySelector('#feed'); f.scrollTop = i * f.clientHeight; }, per + 2); await wait(900);
  await p.reload(); await wait(1000);
  ok(await text('#count') === 'Quote ' + (per + 3), 'reload resumes inside the second round');
  ok(await p.locator('#update').isVisible() === false, 'settings are closed');
  await p.click('#menu'); ok((await text('#library')).startsWith(N + ' quotes'), 'settings show the library size');
  const next = JSON.parse(JSON.stringify(DATA)); next.rev += 1; next.quotes.push({ id: 'q99-1', type: 'quran', text: 'Test quote.', by: 'Quran', src: 'Quran 94:5', theme: 'Hope' });
  const serve = body => p.route(/raw\.githubusercontent\.com/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) }));
  await serve(Object.assign(JSON.parse(JSON.stringify(next)), { quotes: next.quotes.map((q, i) => i ? q : { ...q, src: 'Some website' }) })); await p.click('#update'); await wait(700);
  ok((await text('#library')).startsWith(N + ' quotes'), 'tampered quote data is refused');
  await p.unroute(/raw\.githubusercontent\.com/); await serve(next); await p.click('#update'); await wait(700);
  ok((await text('#library')).startsWith((N + 1) + ' quotes') && (await text('#toast')).includes('1 new quotes added'), 'new quotes are delivered to the app');
  await p.unroute(/raw\.githubusercontent\.com/); await p.click('#close'); await p.reload(); await wait(1000);
  ok(await p.locator('.card[data-id]').count() === N + 1, 'delivered quotes are kept after a restart');
  await p.evaluate(() => { localStorage.removeItem('dailyquotes.data'); }); await p.reload(); await wait(900);
  await p.click('[data-tab=fy]'); await p.locator('#chips button', { hasText: 'Hope' }).click(); await wait(600);
  ok(await p.locator('.card[data-id]').count() === DATA.quotes.filter(q => q.theme === 'Hope').length, 'a theme chip narrows the feed');
  await p.getByRole('button', { name: 'All', exact: true }).click(); await wait(600);

  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('dailyquotes.v1')); d.pos.day = '1'; d.pos.tab = 'saved'; localStorage.setItem('dailyquotes.v1', JSON.stringify(d)); window.addEventListener('pagehide', () => localStorage.setItem('dailyquotes.v1', JSON.stringify(d))); });
  await p.reload(); await wait(900);
  ok(await p.getAttribute('[data-tab=fy]', 'aria-selected') === 'true' && await text('#count') === 'Quote 1', 'a new day opens on the new daily quote');

  /* version 1 data: no belief choices, saves of old quotes */
  const old = await browser.newContext(); const o = await old.newPage(); o.on('pageerror', e => errors.push(e.message));
  await o.addInitScript(() => localStorage.setItem('dailyquotes.v1', JSON.stringify({ st: { seed: 5, saved: { w1: 1, q1: 2 }, written: { w_a: { id: 'w_a', text: 'Old one', by: 'You', cat: 'Yours', created: 1 } } }, pos: { tab: 'fy', day: '2026-11-25', ids: {}, at: 1 } })));
  await o.goto(url); await o.waitForTimeout(900);
  ok(await o.textContent('[data-tab=saved]') === 'Saved 0' && await o.textContent('[data-tab=written]') === 'Written 1', 'older data carries over and missing quotes are skipped');

  /* autoplay, with a fake clock */
  const actx = await browser.newContext({ viewport: { width: 390, height: 780 } }), ap = await actx.newPage(); ap.on('pageerror', e => errors.push(e.message));
  await ap.clock.install();
  await ap.addInitScript(() => { if (!localStorage.getItem('dailyquotes.v1')) localStorage.setItem('dailyquotes.v1', JSON.stringify({ st: { seed: 3, beliefs: ['jainism'], saved: {}, written: {}, settings: { size: '1' } }, pos: {} })); });
  await ap.goto(url); await ap.clock.runFor(1500); await ap.waitForTimeout(300);
  const at = s => ap.textContent(s), real = ms => ap.waitForTimeout(ms);
  ok(await at('#count') === 'Quote 1', 'autoplay test starts on the daily quote');
  await ap.click('#auto'); await ap.clock.runFor(2000);
  ok(await ap.getAttribute('#auto', 'aria-pressed') === 'true' && (await ap.getAttribute('#bar i', 'style')).includes('scaleX(0.'), 'autoplay shows a progress bar');
  await ap.dispatchEvent('#feed', 'pointerdown'); await ap.clock.runFor(30000); await real(600);
  ok(await at('#count') === 'Quote 1', 'holding the screen pauses autoplay');
  await ap.dispatchEvent('#feed', 'pointerup'); await ap.clock.runFor(26000); await real(900);
  const moved = await at('#count'); ok(moved !== 'Quote 1', 'autoplay moves to the next quote by itself');
  await ap.click('#auto'); ok(await ap.getAttribute('#auto', 'aria-pressed') === 'false', 'autoplay can be stopped');
  await ap.clock.runFor(60000); await real(500); ok(await at('#count') === moved, 'a stopped autoplay stays put');
  await actx.close();

  await p.evaluate(() => navigator.serviceWorker.ready); await wait(800); await ctx.setOffline(true); await p.reload(); await wait(900);
  ok(await p.locator('.card[data-id]').count() > 0, 'works offline after first visit'); await ctx.setOffline(false);

  for (const [w, h] of [[320, 568], [768, 1024]]) {
    await p.setViewportSize({ width: w, height: h }); await wait();
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll at ' + w + 'px'); await shot('w' + w);
  }

  /* the single-file claude.ai build, with no claude runtime present */
  const a = await browser.newPage(); a.on('pageerror', e => errors.push(e.message));
  await a.setContent('<!doctype html><meta charset="utf-8">' + fs.readFileSync(__dirname + '/../dist/claude-artifact.html', 'utf8')); await a.waitForTimeout(900);
  ok(await a.locator('.card[data-id]').count() === N, 'single-file build starts');

  ok(errors.length === 0, 'no page errors ' + errors.join(' | '));
  console.log('\n' + passed + ' browser checks passed'); await browser.close(); server.close();
})().catch(e => { console.error(e.message); process.exit(1); });

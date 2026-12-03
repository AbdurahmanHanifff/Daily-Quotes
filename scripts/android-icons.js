/* Draws the Android launcher icons into android/app/src/main/res. Run: node scripts/android-icons.js */
const { chromium } = require('playwright'), path = require('path');
const res = path.join(__dirname, '..', 'android/app/src/main/res');
const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const mark = (size, circle) => `<div style="width:${size}px;height:${size}px;display:grid;place-items:center"><div style="width:${circle}px;height:${circle}px;border-radius:50%;background:#ffc94d;display:grid;place-items:center;overflow:hidden"><span style="font:${circle * .85}px Georgia,serif;color:#17130a;line-height:1;position:relative;top:${circle * .2}px">“</span></div></div>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (file, size, html, transparent) => { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<body style="margin:0;background:${transparent ? 'transparent' : '#10141c'}">${html}</body>`); await p.screenshot({ path: file, omitBackground: !!transparent }); };
  for (const [d, k] of Object.entries(dens)) {
    const dir = path.join(res, 'mipmap-' + d), s = Math.round(48 * k), f = Math.round(108 * k);
    await shot(path.join(dir, 'ic_launcher.png'), s, mark(s, s * .68));
    await shot(path.join(dir, 'ic_launcher_round.png'), s, `<div style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden">${mark(s, s * .68)}</div>`);
    await shot(path.join(dir, 'ic_launcher_foreground.png'), f, mark(f, f * .44), true);
  }
  await b.close();
})();

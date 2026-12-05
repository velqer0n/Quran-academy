// Снимки 3D-фигуры для salah-details: файлы сайта отдаются через page.route (без отдельного сервера)
// Запуск: node .claude/scripts/capture-salah-details.js <папка для png> .claude/scripts/salah-details-shots.json, затем png → salah-details/*.webp (600×582, качество 80)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const APP = '/home/user/Quran-academy';
const OUT = process.argv[2];
const SHOTS = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 800, height: 900 }, deviceScaleFactor: 1 })).newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.route(/^https?:\/\//, r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'app.local') return r.abort();
    const f = path.join(APP, decodeURIComponent(u.pathname));
    if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: MT[path.extname(f)] || 'application/octet-stream' });
  });
  await p.goto('http://app.local/index.html');
  await p.waitForTimeout(2500);
  await p.evaluate(async () => {
    document.body.innerHTML = '';
    document.body.style.margin = '0';
    const h = document.createElement('div');
    h.id = 'cap';
    h.style.cssText = 'width:600px;background:radial-gradient(ellipse at 50% 40%,#1e3a5f 0%,#0f172a 75%)';
    h.setAttribute('data-maxh', '582');
    document.body.appendChild(h);
    const T = await loadSalahThree();
    window._r = salah3dCreate(h, T, false, false);
    await new Promise(res => { window._r.onModel(res); setTimeout(res, 40000); });
  });
  for (const s of SHOTS) {
    await p.evaluate(s => {
      const P = SALAH_POSES_ANIM[s.pose];
      const v = { yaw: s.yaw, el: s.el, zoom: s.zoom || 1, panX: s.panX || 0, panY: s.panY || 0, focus: s.focus || null, ghost: !!s.ghost, frame: { a: s.pose, b: s.pose, k: 1 }, fingerW: s.finger || 0, pov: false };
      for (let i = 0; i < 60; i++) window._r.render(P, v, s.gaze || null, 0, null);
    }, s);
    await p.waitForTimeout(200);
    await (await p.$('#cap canvas')).screenshot({ path: OUT + '/' + s.name + '.png' });
  }
  console.log('hasModel', await p.evaluate(() => window._r.hasModel()), 'errs', errs.filter(e => !/ERR_FAILED/.test(e)).slice(0, 5));
  await b.close();
})();

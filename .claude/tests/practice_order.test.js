// 7.104: Практика — в играх только пройденное в Курсе (на любом уровне), игры и ступени открываются по пройденным урокам.
// Запуск из корня сайта: node .claude/tests/practice_order.test.js  (нужен Playwright с Chromium)
const path = require('path');
const { chromium } = require('playwright');
const APP = process.env.APP_DIR || path.resolve(__dirname, '..', '..');
const STAGES = {
  'после фатхи': ['c1_orient', 'c2_bt', 'c2_bt2', 'c2_fatha'],
  'конец гл.2': ['c1_orient', 'c2_bt', 'c2_bt2', 'c2_fatha', 'c3_mn', 'c2_ku', 'c3_kl', 'c2_read', 'c2_final'],
  'конец гл.3': ['c1_orient', 'c2_bt', 'c2_bt2', 'c2_fatha', 'c3_mn', 'c2_ku', 'c3_kl', 'c2_read', 'c2_final', 'c4_sukun', 'c3_hwy', 'c4_madd', 'c2_dr', 'c2_dr2', 'c3_ss', 'c3_fq', 'c3_final']
};
const GAMES = ['letters', 'names', 'minimal-pairs', 'speak', 'listenwrite', 'pairs', 'quick', 'inword', 'blend', 'fillgap', 'sr-syl', 'qaida', 'join', 'sr-word', 'dictation', 'joinmic', 'sr-ayah', 'speak-ayah', 'rules', 'findrule'];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/^https?:\/\//, r => r.abort());
  await p.goto('file://' + path.join(APP, 'index.html')); await p.waitForTimeout(2500);
  const fails = [], info = [];
  for (const [stage, ids] of Object.entries(STAGES)) {
    const r = await p.evaluate(([ids, GAMES]) => {
      const S = c2St(); S.done = {}; ids.forEach(id => S.done[id] = Date.now());
      const kn = window.c2PKnNow(), bad = [], open = [];
      GAMES.forEach(g => { for (let lv = 1; lv <= 3; lv++) { for (let t = 0; t < 4; t++) {
        let st = []; try { st = c2PSteps(g, lv); } catch (e) { bad.push(g + ' L' + lv + ' ОШИБКА ' + e.message); break; }
        if (st.length >= 3 && t === 0) open.push(g + lv);
        if (st.length >= 3) st.forEach(s => { if (s.k !== 'findrule' && !c2PKnOk(s, kn)) bad.push(g + ' L' + lv + ': ' + JSON.stringify(s).match(/[ء-ْٰٱ]+/g).join(' ').slice(0, 60)); });
      } } });
      // findrule — только когда пройдено правило таджвида с разметкой
      if (!kn.rules.some(rid => { const R = c2Rule(rid); return R && R.tags && R.tags.length; }) && c2PSteps('findrule', 1).length) bad.push('findrule открыт до таджвида');
      // «Узнай аят» и «Карточки»
      const ay = c2PAyahs().filter(a => c2PKnOk(a.full, kn)).length;
      return { bad: [...new Set(bad)].slice(0, 8), open: open.length, ay };
    }, [ids, GAMES]);
    info.push(stage + ': открыто уровней ' + r.open + ' из ' + GAMES.length * 3 + ', читаемых аятов ' + r.ay);
    r.bad.forEach(x => fails.push(stage + ' — ' + x));
  }
  if (errs.length) fails.push('ошибки страницы: ' + errs.slice(0, 3).join(' | '));
  console.log('практика: непройденное в играх — ' + (fails.length ? fails.length + ' замечаний' : '0, ок'));
  info.forEach(x => console.log('  ' + x));
  fails.forEach(x => console.log('FAIL ' + x));
  if (fails.length) process.exitCode = 1;
  await b.close();
})();

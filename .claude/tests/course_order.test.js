// 7.104: в каждом уроке Курса — только пройденные буквы, огласовки и знаки (включая неверные варианты и примеры к правилам).
// Запуск из корня сайта: node .claude/tests/course_order.test.js  (нужен Playwright с Chromium)
const path = require('path');
const { chromium } = require('playwright');
const APP = process.env.APP_DIR || path.resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/^https?:\/\//, r => r.abort());
  await p.goto('file://' + path.join(APP, 'index.html')); await p.waitForTimeout(2500);
  const res = await p.evaluate(() => {
    const out = [], LET = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
    const MK = { 'َ': 'fatha', 'ِ': 'kasra', 'ُ': 'damma' }, RL = { 'ْ': 'sukun', 'ۡ': 'sukun', 'ّ': 'shadda', 'ً': 'tanween', 'ٌ': 'tanween', 'ٍ': 'tanween', 'ٰ': 'madd', 'ٓ': 'maddf' };
    const SPEC = { 'ء': 'hamza', 'أ': 'hamza', 'إ': 'hamza', 'ؤ': 'hamza', 'ئ': 'hamza', 'ٱ': 'hamza', 'آ': 'hamza', 'ة': 'tamarbuta', 'ى': 'tamarbuta', '\u06DF': 'mushaf', '\u06E5': 'mushaf', '\u06E6': 'mushaf' };
    const NORM = { 'ى': 'ي', 'ة': 'ت', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ؤ': 'و', 'ئ': 'ي' };
    const check = (l, kn, w, where, bad) => {
      for (const ch of w) {
        const b0 = NORM[ch] || ch;
        if (LET.includes(b0) && !kn.letters.includes(b0)) bad['буква ' + b0 + ' (' + where + ': ' + w + ')'] = 1;
        if (MK[ch] && !kn.marks.includes(MK[ch])) bad['огласовка ' + MK[ch] + ' (' + where + ': ' + w + ')'] = 1;
        if (RL[ch] && !kn.rules.includes(RL[ch]) && !(ch === 'ٓ' && kn.rules.includes('madd'))) bad[RL[ch] + ' (' + where + ': ' + w + ')'] = 1;
        if (SPEC[ch] && !kn.rules.includes(SPEC[ch])) bad[SPEC[ch] + ' ' + ch + ' (' + where + ': ' + w + ')'] = 1;
      }
    };
    c2AllLessons().forEach(l => {
      if (l.type === 'surah' || l.type === 'orient') return; // суры целиком — после всех правил; вводный урок слово не читает, а показывает направление
      const kn = c2Known(l.id, true), bad = {};
      for (let t = 0; t < 10; t++) {
        let st = []; try { st = c2Steps(l) } catch (e) { bad['ОШИБКА ' + e.message] = 1; break; }
        st.forEach(s => {
          if (s.k === 'info') return;
          let js = JSON.stringify(s);
          if (s.k === 'meetrule') { const R = c2Rule(s.r); if (R && R.meet) js += ' ' + R.meet[0]; }
          (js.match(/[ء-ْٰٱۖ-ۭ]+/g) || []).forEach(w => check(l, kn, w, s.k, bad));
        });
      }
      const k = Object.keys(bad); if (k.length) out.push(l.id + ' [' + k.length + ']: ' + k.slice(0, 6).join('; '));
    });
    return out;
  });
  if (errs.length) res.push('ошибки страницы: ' + errs.slice(0, 3).join(' | '));
  console.log('курс: непройденное в уроках — ' + (res.length ? res.length + ' уроков' : '0, ок'));
  res.forEach(x => console.log('FAIL ' + x));
  if (res.length) process.exitCode = 1;
  await b.close();
})();

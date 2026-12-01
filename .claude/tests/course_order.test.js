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
        if (RL[ch] && !kn.rules.includes(RL[ch])) bad[RL[ch] + ' (' + where + ': ' + w + ')'] = 1;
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
    // 7.111: «Мои первые слова» — тоже только пройденное к уроку, после которого слово открывается
    (typeof C2_MILES !== 'undefined' ? C2_MILES : []).forEach(m => {
      const kn = c2Known(m.after, true), bad = {};
      if (!c2Lesson(m.after)) bad['нет урока ' + m.after] = 1;
      for (let t = 0; t < 5; t++) c2MileSteps(m).forEach(s => {
        if (s.k === 'info' || s.k === 'place') { check(null, kn, s.ar || s.word || '', s.k, bad); return; }
        if (s.k === 'ayah') { const ay = (wbwStudyAyahsFor(s.s) || []).filter(x => +x.ayah === +s.a)[0]; (ay ? ay.words : []).forEach(w => check(null, kn, w.ar, 'ayah', bad)); return; }
        (JSON.stringify(s).match(/[\u0621-\u0652\u0670\u0671\u06D6-\u06ED]+/g) || []).forEach(w => check(null, kn, w, s.k, bad));
      });
      // итоговый экран слова и тексты занятия
      [m.fact[0], m.fact[1], m.txt[0], m.txt[1]].forEach(x => (String(x).match(/[\u0621-\u0652\u0670\u0671\u06D6-\u06ED]+/g) || []).forEach(w => check(null, kn, w, 'текст', bad)));
      const k = Object.keys(bad); if (k.length) out.push('слово ' + m.id + ' [' + k.length + ']: ' + k.slice(0, 5).join('; '));
    });
    // 7.118: в каждом задании ровно один верный ответ и нет одинаковых вариантов (ru и kk)
    ['ru', 'kk'].forEach(lg => { state.settings.lang = lg; c2AllLessons().forEach(l => { for (let tt = 0; tt < 4; tt++) { let st = []; try { st = c2Steps(l); } catch (e) { out.push('ошибка ' + l.id + ': ' + e.message); return; }
      st.forEach(s => { const o = s.o; if (!o || !o.length) return; const uniq = new Set(o).size === o.length;
        const right = s.k === 'meaning' ? s.mean : s.k === 'listenword' ? s.w.ar : (s.k === 'readword' || s.k === 'readsyl') ? s.ans : s.k === 'listensyl' ? s.ar : null;
        if (right != null && o.indexOf(right) < 0) out.push(lg + ' ' + l.id + ' ' + s.k + ': нет верного ответа среди вариантов');
        if (right != null && !uniq) out.push(lg + ' ' + l.id + ' ' + s.k + ': одинаковые варианты ' + o.join(' / ')); }); } }); }); state.settings.lang = 'ru';
    // 7.118: транскрипция в объяснениях правил = транскрипция сайта (ru и kk); формы «без остановки» — намеренные
    const WASL_OK = ['рабби', 'с̱умма', 'с̱уммә', 'бун', 'бин', 'бан', 'бән', 'китаабун', 'китәәбун', 'ляху', 'бихи', 'ләһу', 'биһи'];
    const RXT = /([\u0621-\u06ED][\u0621-\u06ED ]*[\u0621-\u06ED])\s*(?:=|—|→)?\s*«([^»]{2,30})»/g, seenT = {};
    c2AllLessons().forEach(l => { if (l.type !== 'rule' || seenT[l.rule]) return; seenT[l.rule] = 1; const R = c2Rule(l.rule);
      [0, 1].forEach(li => { const s = R.meet[li]; let m; RXT.lastIndex = 0; while ((m = RXT.exec(s))) { const ar = m[1].trim().split(' ').slice(-3).join(' '), hand = m[2];
        if (WASL_OK.indexOf(hand) >= 0) continue; state.settings.lang = li ? 'kk' : 'ru'; const eng = c2Tr(ar); state.settings.lang = 'ru';
        if (hand.toLowerCase() !== eng.toLowerCase()) out.push('транскрипция в «' + l.rule + '» (' + (li ? 'kk' : 'ru') + '): ' + ar + ' «' + hand + '», у сайта «' + eng + '»'); } }); });
    // 7.113: у каждого правила курса — ссылка «Подробнее в Теории» на существующую карточку
    const seenR = {}; c2AllLessons().forEach(l => { if (l.type !== 'rule' || seenR[l.rule]) return; seenR[l.rule] = 1; const k = c2RefKey(l.rule);
      const ok = k === 'MS' || (k.indexOf('H:') === 0 && HARAKAT.some(h => h.name === k.slice(2))) || (k.indexOf('R:') === 0 && TAJWEED_RULES.concat(ARABIC_RULES).some(x => x.title === k.slice(2)));
      if (!ok) out.push('нет ссылки в Теорию у правила ' + l.rule + (k ? ' (' + k + ')' : '')); });
    // 7.111: числа «слов Корана» на конце урока — есть у каждого урока и не убывают по ходу курса
    let prev = -1; c2AllLessons().forEach(l => { const q = C2_QSTAT[l.id]; if (!q) out.push('нет чисел слов Корана у урока ' + l.id); else { if (q[0] < prev) out.push('числа слов убывают на ' + l.id); prev = q[0]; } });
    return out;
  });
  if (errs.length) res.push('ошибки страницы: ' + errs.slice(0, 3).join(' | '));
  console.log('курс: непройденное в уроках — ' + (res.length ? res.length + ' уроков' : '0, ок'));
  res.forEach(x => console.log('FAIL ' + x));
  if (res.length) process.exitCode = 1;
  await b.close();
})();

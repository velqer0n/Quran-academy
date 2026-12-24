// Раздел «Учёба» (с 7.167): буквы и их качества, вопросы, разбор слов, казахские слоги.
// Списки качеств букв — по «Хидаят аль-кари» аль-Марсафи (гл. 2, разделы 4–5), казахские слоги — по учебнику Муфтията (решение 7.73).
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'logic-app.js'), 'utf8');
const ctx = { window: {}, console, kk: false, isKk: () => ctx.kk }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'data-quran-learning.js'), 'utf8') +
  '\n;this.D={ARABIC_LETTERS,TAJWEED_RULES,ARABIC_RULES,LESSON_QUIZZES,LESSONS,MORPH_DATA,PRACTICE_WORDS,PRACTICE_PHRASES,HARAKAT,SYLLABLE_DRILLS}', ctx);
const cut = (a, b) => { const i = src.indexOf(a); return src.slice(i, src.indexOf(b, i)); };
vm.runInContext(cut('    const SIF_PAIRS', '    function sifOf') + ';this.X={SIF_PAIRS,SIF_SINGLE,SIF_MAKHRAJ}', ctx);
const s = src.indexOf('    const BASE_CONSONANT_SOUND = {');
vm.runInContext(src.slice(s, src.indexOf('    // 6.104: у букв', s)) + ';this.H={sylTr,consSound}', ctx);
vm.runInContext(cut('    const TAJWEED_GLOSSARY = {', '    function twGloss') + ';this.G={ru:TAJWEED_GLOSSARY,kk:TAJWEED_GLOSSARY_KK}', ctx);
const { D, X, H, G } = ctx;
let bad = 0, n = 0; const ok = (t, c) => { n++; if (!c) { bad++; console.log('✗ ' + t); } };
const same = (a, b) => [...a].sort().join('') === [...b].sort().join('');

// 28 букв, имена и описания на двух языках
ok('28 букв', D.ARABIC_LETTERS.length === 28 && new Set(D.ARABIC_LETTERS.map(l => l.ch)).size === 28);
D.ARABIC_LETTERS.forEach(l => ok('буква ' + l.ch + ': ru и kk', l.name && l.nameKk && l.note && l.noteKk && l.teacherNote && l.teacherNoteKk && l.forms.length === 4));
// качества букв
const S = {}; X.SIF_PAIRS.forEach(p => ['a', 'm'].forEach(k => p[k] && (S[p[k].id] = p[k].L))); X.SIF_SINGLE.forEach(x => S[x.id] = x.L);
Object.entries({ hams: 'فحثهشخصسكت', shidda: 'ءجدقطبكت', tawassut: 'لنعمر', istila: 'خصضغطقظ', itbaq: 'صضطظ', idhlaq: 'فرمنلب', safir: 'صسز', qalqala: 'قطبجد', lin: 'وي', inhiraf: 'لر', takrir: 'ر', tafashshi: 'ش', istitala: 'ض' })
  .forEach(([id, L]) => ok('качество ' + id, S[id] && same(S[id], L)));
ok('17 мест выхода', X.SIF_MAKHRAJ.length === 17);
ok('каждая буква имеет место', [...'ءبتثجحخدذرزسشصضطظعغفقكلمنهوي'].every(c => X.SIF_MAKHRAJ.some(m => m.L.includes(c))));
// солнечные и лунные, группы нуна
const sun = [...'تثدذرزسشصضطظلن'], moon = [...'ءبغحجكوخفعقيمه'];
ok('14 + 14', new Set(sun.concat(moon)).size === 28);
const sm = D.TAJWEED_RULES.find(r => /Солнечные/.test(r.title));
ok('списки солнечных и лунных в тексте', sun.every(c => /Солнечные буквы \(14\): ([^—]+)—/.exec(sm.detail)[1].includes(c)) && moon.every(c => /Лунные буквы \(14\): ([^—]+)—/.exec(sm.detail)[1].includes(c)));
// правила: пункты ru и kk совпадают по числу
const pts = t => (t.match(/^\d+\)/gm) || []).length;
D.TAJWEED_RULES.concat(D.ARABIC_RULES).forEach(r => { ok('правило ' + r.title + ': kk', r.shortKk && r.detailKk && r.titleKk); ok('пункты ' + r.title + ' ' + pts(r.detail) + '/' + pts(r.detailKk), pts(r.detail) === pts(r.detailKk)); });
ok('мадд лязим везде 6', !/ля?зим\) = 4/.test(fs.readFileSync(path.join(root, 'data-quran-learning.js'), 'utf8')));
// вопросы: ответ существует, вариантов-двойников нет
Object.entries(D.LESSON_QUIZZES).forEach(([id, qs]) => qs.forEach(q => ok('вопрос ' + id + ' ' + q.q, q.opts[q.a] !== undefined && new Set(q.opts).size === q.opts.length)));
D.LESSONS.forEach(l => ok('урок ' + l.id, l.body.length === l.bodyKk.length));
// разбор слов
let w = 0; Object.entries(D.MORPH_DATA).forEach(([k, ws]) => ws.forEach(x => { w++; if (/[а-яё]/i.test((x.root || '') + (x.lemma || '') + x.ar)) ok(k + ' кириллица в арабском ' + x.root, false); }));
ok('разбор слов есть', w > 2700);
// казахские слоги
ctx.kk = true; const M = { a: { v: 'а', k: 'a' }, i: { v: 'и', k: 'i' }, u: { v: 'у', k: 'u' } };
const row = c => ['a', 'i', 'u'].map(k => H.sylTr(c, M[k])).join(' ');
Object.entries({ 'ب': 'бә би бу', 'ت': 'тә ти ту', 'ج': 'джә джи джу', 'ق': 'қа қи қу', 'ك': 'кә ки ку', 'ص': 'са си су', 'ط': 'та ти ту', 'خ': 'ха хи ху', 'ح': 'хә хи ху', 'ر': 'ра ри ру' }).forEach(([c, r]) => ok('kk ' + c + ': ' + row(c), row(c) === r));
ctx.kk = false; ok('ru ب', row('ب') === 'ба би бу');
ok('в текстах нет старых гласных ү/у, ә/о, и/ы', !/«?(ү\/у|ә\/о|и\/ы)»?/.test(src.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n')));
D.PRACTICE_WORDS.concat(D.PRACTICE_PHRASES).forEach(x => ok('слово ' + x.ar, x.trKk && x.meaningKk && x.tr && x.meaning));
ok('огласовки на казахском', D.HARAKAT.every(h => h.nameKk && h.noteKk));
ok('словарь терминов на двух языках', Object.keys(G.ru).join() === Object.keys(G.kk).join());
console.log((bad ? '✗ ' : '✓ ') + 'learning: проверок ' + n + ', слов в разборе ' + w + ', ошибок ' + bad);
process.exitCode = bad ? 1 : 0;

// Проверка ссылок на аяты и смеси алфавитов во всех текстах сайта (с 7.163).
// 1) каждая ссылка «сура:аят» существует; 2) списки аятов тем и имён без повторов;
// 3) внутри русских и казахских слов нет латинских букв-двойников.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const N = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const files = fs.readdirSync(root).filter(f => (/^data-.*\.js$/.test(f) && !/changelog|hadith-full/.test(f)) || f === 'logic-app.js');
let bad = 0, refs = 0, lists = 0;
const fail = s => { bad++; console.log('✗ ' + s); };
const REF = /(?<![\d:.\w])(\d{1,3}):(\d{1,3})(?:\s*[–—-]\s*(\d{1,3})(?![\d:]))?(?![\d:\w%])/g;
const CYR = 'А-Яа-яёЁӘәҒғҚқҢңӨөҰұҮүҺһІі';
const MIX = new RegExp('[' + CYR + '][aceopxhiyABCEHKMOPTXw](?=[' + CYR + ',.;:»")\\s])|(?<![\\\\A-Za-z])[aceopxhABCEHKMOPTXw][' + CYR + ']{2,}', 'g');
for (const f of files) {
  fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((l, i) => {
    const quoted = /['"`«(]/.test(l) && !/^\s*\/\//.test(l);
    if (!quoted) return;
    for (const m of l.matchAll(REF)) {
      const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a;
      if (/^0\d/.test(m[1]) || /^0/.test(m[2]) || s === 0) continue;           // время суток
      if (f === 'data-fiqh-book.js' && m[0] === '22:87') continue;              // пояснение об опечатке в книге
      const around = l.slice(Math.max(0, m.index - 14), m.index + m[0].length + 8);
      if (s > 114 || a > N[s - 1] || b > N[s - 1] || b < a) {
        if (s <= 24 && a < 60 && /\d{1,2}:\d{2}/.test(m[0]) && !/Коран|Құран|сура|аят/i.test(around)) continue; // часы
        fail(f + ':' + (i + 1) + ' нет такого аята: ' + around);
      } else refs++;
    }
    if (f !== 'data-quran-learning.js') for (const m of l.matchAll(MIX)) fail(f + ':' + (i + 1) + ' латиница в слове: ' + l.slice(Math.max(0, m.index - 15), m.index + 15));
    for (const m of l.matchAll(/ayahs:\s*(\[[^\]]*\]|'[^']*')/g)) {
      const a = m[1].match(/\d+:\d+/g) || []; if (!a.length) continue; lists++;
      if (new Set(a).size !== a.length) fail(f + ':' + (i + 1) + ' повтор в списке аятов');
    }
  });
}
// имена Аллаха: аяты, которые говорят не об Аллахе или без этого имени, не должны вернуться
const la = fs.readFileSync(path.join(root, 'logic-app.js'), 'utf8');
[['الرؤوف', '9:128'], ['النور', '33:46'], ['التواب', '4:18'], ['العليم', '3:2']].forEach(([n, r]) => {
  const m = la.match(new RegExp("'" + n + "': '([^']*)'"));
  if (!m) fail('нет списка имени ' + n); else if (m[1].split(', ').includes(r)) fail(n + ': ' + r + ' не про это имя');
});
console.log(bad ? 'ОШИБОК: ' + bad : 'ayah_refs: ок, ссылок ' + refs + ', списков ' + lists);
process.exit(bad ? 1 : 0);

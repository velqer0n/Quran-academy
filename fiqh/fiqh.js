// fiqh.js — приложение «Фикх»: три вкладки — «Правила» (намаз / очищение), «Тест» и «Книга» (7.146).
// Данные — общие с сайтом: ../data-islamic-knowledge.js (HANAFI_SALAH_BOOK, TAHARAH_BOOK),
// вопросы и поиск — ../data-fiqh.js (qzGenSalah, qzGenTaharah, wiSearch, hsForgotData, QZS_SCEN).
// Свой прогресс, ошибки и настройки — ключи fiqh_* (отдельно от сайта).
(function () {
  'use strict';
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var S = {
    who: LS.get('fiqh_who', 'm') === 'w' ? 'w' : 'm',
    lang: (function () { try { return localStorage.getItem('fiqh_lang') === 'kk' ? 'kk' : 'ru'; } catch (e) { return 'ru'; } })(),
    force: null,            // язык, на котором сейчас составляются вопросы (оба языка сразу)
    tab: 'rules', part: LS.get('fiqh_part', 'namaz'), q: '',
    done: LS.get('fiqh_done', {}), cfg: LS.get('fiqh_cfg', { topic: 'all', subs: ['mix'], diff: 'easy', count: 10 }),
    run: null, mistOpen: false
  };
  // глобальная isKk() нужна общему файлу data-fiqh.js
  window.isKk = function () { return (S.force || S.lang) === 'kk'; };
  var kk = function () { return S.lang === 'kk'; };
  var T = function (ru, k) { return kk() ? k : ru; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var $ = function (id) { return document.getElementById(id); };
  function toast(m) { var t = $('fq-toast'); t.textContent = m; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 2200); }

  // ===== Правила =====
  var NAMAZ = [
    { id: 'shurut', ic: '📋', t: ['Условия (шарты)', 'Шарттар'], d: ['без них намаза нет', 'оларсыз намаз болмайды'], c: '#f87171' },
    { id: 'arkan', ic: '🧱', t: ['Фарзы (рукны)', 'Парыздар (рүкіндер)'], d: ['основа намаза', 'намаздың негізі'], c: '#f87171' },
    { id: 'wajib', ic: '⚖️', t: ['Ваджибы', 'Уәжіптер'], d: ['забыл — саджда сахв', 'ұмытса — сәһу сәждесі'], c: '#fbbf24' },
    { id: 'sunan', ic: '🌿', t: ['Сунны', 'Сүннеттер'], d: ['по примеру Пророка ﷺ', 'Пайғамбар ﷺ үлгісі бойынша'], c: '#4ade80' },
    { id: 'mustahabb', ic: '✨', t: ['Мустахабы (адабы)', 'Мұстахабтар (әдептер)'], d: ['желательно', 'жасаған абзал'], c: '#93c5fd' },
    { id: 'mufsidat', ic: '⛔', t: ['Что нарушает намаз', 'Намазды не бұзады'], d: ['намаз нужно повторить', 'намазды қайта оқу керек'], c: '#f87171' },
    { id: 'notNull', ic: '🟢', t: ['Похоже, но не нарушает', 'Ұқсас, бірақ бұзбайды'], d: ['намаз действителен', 'намаз жарамды'], c: '#4ade80' },
    { id: 'makruh', ic: '⚠️', t: ['Макрух (нежелательно)', 'Мәкрүһ (жағымсыз)'], d: ['намаз действителен, но с недостатком', 'намаз жарамды, бірақ кемшілікпен'], c: '#fb923c' },
    { id: 'notMakruh', ic: '👌', t: ['Не макрух', 'Мәкрүһ емес'], d: ['можно', 'болады'], c: '#4ade80' },
    { id: 'sahw', ic: '🤔', t: ['Если забыл (саджда сахв)', 'Ұмытып кетсе (сәһу сәждесі)'], d: ['что делать при ошибке', 'қателескенде не істеу керек'], c: '#fbbf24' }
  ];
  function namazItems(id) {
    var B = HANAFI_SALAH_BOOK, L = kk() ? 1 : 0;
    if (id === 'sahw') return null;
    return (B[id] || []).map(function (it) {
      if (it.t) return { b: L ? (it.tKk || it.t) : it.t, d: L ? (it.dKk || it.d) : it.d, f: it.f ? (L ? (it.fKk || it.f) : it.f) : '', p: it.p };
      return { d: L ? (it.kk || it.ru) : it.ru, f: it.f ? (L ? (it.fKk || it.f) : it.f) : '', p: it.p };
    });
  }
  // 7.157: списки по ходу намаза. Сунны/ваджибы/мустахабы — порядок и блоки из HANAFI_SALAH_BOOK (order/blocks),
  // «нарушает» и «макрух» — по смыслу, порядок внутри группы — по страницам книги
  var STEP = { start: ['🙌', 'Начало: такбир', 'Басы: тәкбір'], qiyam: ['🧍', 'Кыям и чтение', 'Қиям және оқу'], ruku: ['🙇', 'Руку‘ и выпрямление', 'Рүкүғ және түзелу'],
    sujud: ['⬇️', 'Суджуд', 'Сәжде'], qada: ['🧎', 'Сидения (ташаххуд)', 'Отырыстар (тәшәһһуд)'], salam: ['👋', 'Салам', 'Сәлем'], any: ['🔁', 'В любой момент намаза', 'Намаздың кез келген сәтінде'], special: ['👥', 'Имам, за имамом, витр, Иды', 'Имам, имамға ұйыған, уітір, айттар'] };
  var GROUPS = {
    mufsidat: [['💬', 'Речь и звуки', 'Сөз және дыбыс', 'speech duaPeople salamWord cough cry laugh'], ['🏃', 'Движения и еда', 'Қимыл және тамақ', 'muchAction chest eat'],
      ['💧', 'Омовение и аурат', 'Дәрет және әурет', 'awrah water wudu leave janaba'], ['📖', 'Такбир и чтение', 'Тәкбір және оқу', 'hamza mushaf'],
      ['⏳', 'Условия, время, сознание', 'Шарттар, уақыт, ес-түс', 'shart mind time sleep tartib'], ['👥', 'Имам и стоящие за ним', 'Имам және оған ұйығандар', 'ahead deputy']],
    makruh: [['👕', 'Одежда', 'Киім', 'workClothes images izar bareHead headband sadl ankles'], ['📍', 'Место и готовность', 'Орын және дайындық', 'places facing urge smallNajasa row'],
      ['🔁', 'Общее, движения, взгляд', 'Жалпы, қимыл, көзқарас', 'sunnaLeft fiddle lean neck knuckles hips counting yawn salamGesture lice eyes sky'], ['🧍', 'Чтение Корана', 'Құран оқу', 'order repeat oneSurah longSecond skip'],
      ['🙇', 'Руку‘', 'Рүкүғ', 'rukuEarly handsKnees liftClothes'], ['⬇️', 'Суджуд', 'Сәжде', 'forearms forehead fingersQibla turban wipeDust'], ['🧎', 'Сидение', 'Отырыс', 'iqa handsThighs'], ['👥', 'Для имама', 'Имамға', 'mihrab raised']]
  };
  // [{ id, ic, t, items }] — если какой-то пункт не попал ни в одну группу, он покажется в конце (автотест это ловит)
  function groupsOf(id) {
    var B = HANAFI_SALAH_BOOK, items = namazItems(id), L = kk() ? 1 : 0, out = [], used = {};
    if (GROUPS[id]) GROUPS[id].forEach(function (g, n) {
      out.push({ id: id + '/' + n, ic: g[0], t: g[L + 1], items: g[3].split(' ').map(function (k) { var i = B[id].findIndex(function (x) { return x.id === k; }); used[i] = 1; return items[i]; }).filter(Boolean) });
    });
    else if (id === 'wajib' || id === 'sunan' || id === 'mustahabb') Object.keys(STEP).forEach(function (st) {
      var a = (B.order[st] || []).filter(function (k) { return k.split(':')[0] === id; }).map(function (k) { var i = +k.split(':')[1]; used[i] = 1; return items[i]; }).filter(Boolean);
      if (a.length) out.push({ id: id + '/' + st, ic: STEP[st][0], t: STEP[st][L + 1], items: a });
    });
    else return null;
    var rest = items.filter(function (x, i) { return !used[i]; });
    if (rest.length) out.push({ id: id + '/rest', ic: '•', t: T('Остальное', 'Қалғаны'), items: rest });
    return out;
  }
  function groupsHtml(id, col) {
    var G = groupsOf(id); if (!G) return listHtml(namazItems(id), col);
    var n = G.reduce(function (a, g) { return a + g.items.length; }, 0);
    if (n <= 20) return G.map(function (g) { return '<div class="fq-sub">' + g.ic + ' ' + esc(g.t) + '</div>' + listHtml(g.items, col); }).join('');
    return '<button type="button" class="fq-all" data-all="' + id + '">' + T('Развернуть всё', 'Барлығын ашу') + '</button>' + G.map(function (g) {
      return '<details class="fq-grp" data-id="' + g.id + '"><summary><span>' + g.ic + '</span><b>' + esc(g.t) + '</b><small>' + g.items.length + '</small><span class="ch">›</span></summary>' + listHtml(g.items, col) + '</details>';
    }).join('');
  }
  function pgTxt(p) { return p ? ' <span class="fq-pg">(' + (kk() ? esc(p) + '-б.' : 'с. ' + esc(p)) + ')</span>' : ''; }
  function listHtml(items, col) {
    return '<ul class="fq-list"' + (col ? ' style="--c:' + col + '"' : '') + '>' + items.map(function (x) {
      return '<li>' + (x.b ? '<b>' + esc(x.b) + '</b>' : '') + (x.d ? '<span class="d">' + esc(x.d) + '</span>' : '') + pgTxt(x.p) + (x.f ? '<span class="f">👩 ' + esc(x.f) + '</span>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function sahwHtml() {
    var F = hsForgotData(kk()), L = kk() ? 1 : 0, h = '';
    h += '<div class="fq-sub">' + T('Главное правило', 'Негізгі ереже') + ' <span class="fq-pg">(' + T('с. 140–141', '140–141-б.') + ')</span></div>';
    h += '<ul class="fq-list">' + F.R.map(function (r) { return '<li style="border-left-color:' + r[0] + '"><b>' + esc(r[1]) + '</b><span class="d">' + esc(r[2]) + '</span></li>'; }).join('') + '</ul>';
    h += '<div class="fq-sub">' + T('Частые случаи', 'Жиі жағдайлар') + '</div>';
    h += '<ul class="fq-list">' + F.cases.map(function (c) { return '<li><span class="d">' + esc(c) + '</span></li>'; }).join('') + '</ul>';
    if (typeof QZS_SCEN !== 'undefined') {
      h += '<div class="fq-sub">' + T('Ситуации', 'Жағдайлар') + ' <span class="fq-pg">(' + T('с. 140–143', '140–143-б.') + ')</span></div>';
      h += '<ul class="fq-list">' + QZS_SCEN.map(function (s) { return '<li><b>' + esc(s.q[L]) + '</b><span class="d">→ ' + esc(s.a[L]) + '. </span><span class="f">' + esc(s.e[L]) + '</span></li>'; }).join('') + '</ul>';
    }
    return h;
  }
  function blocksOf(part) {
    if (part === 'mw') return mwBlocks();
    if (part === 'namaz') return NAMAZ.map(function (s) {
      var L = kk() ? 1 : 0, items = namazItems(s.id), n = items ? items.length : null;
      var body = s.id === 'sahw' ? sahwHtml() : groupsHtml(s.id, s.c);
      if (s.id === 'wajib' && HANAFI_SALAH_BOOK.note) body += '<div class="fq-note">💡 ' + esc(L ? HANAFI_SALAH_BOOK.noteKk : HANAFI_SALAH_BOOK.note) + '</div>';
      return { id: s.id, ic: s.ic, t: s.t[L], d: s.d[L] + (n ? '\u200E · ' + n : ''), body: body };
    });
    var KC = { arkan: '#f87171', shurut: '#f87171', sunan: '#4ade80', mustahabb: '#93c5fd', makruh: '#fb923c', mufsidat: '#f87171', notNull: '#4ade80', grave: '#f87171', light: '#fbbf24', invalid: '#f87171', when: '#a5b4fc', note: '#c084fc', how: '#38bdf8' };
    return TAHARAH_BOOK.parts.map(function (P) {
      var L = kk() ? 1 : 0, body = '';
      if (P.i) body += '<p class="fq-intro">' + esc(P.i[L]) + '</p>';
      P.s.forEach(function (S2) {
        body += '<div class="fq-sub"><i style="background:' + (KC[S2[0]] || '#a5b4fc') + '"></i>' + esc(S2[L + 1]) + '</div>';
        body += listHtml(S2[3].map(function (it) { return { d: it[L], p: it[2] }; }), KC[S2[0]]);
      });
      return { id: P.id, ic: P.ic, t: L ? P.tk : P.t, d: P.p ? (L ? P.p + '-б.' : 'с. ' + P.p) : '', body: body };
    });
  }
  // ===== 7.171: «Для мужчин» и «Для женщин» — только отличия, собранные из той же книги =====
  // [ru, kk, страница, раздел книги (глава:параграф)]. Ничего своего: каждый пункт есть в «Книге» или в правилах намаза с этой страницей (автотест сверяет).
  // { n:[ru,kk], h:'сборник:номер' } — примечание приложения, со ссылкой на хадис.
  var MW = {
    w: [
      { id: 'w-namaz', ic: '🧎', t: ['Намаз', 'Намаз'], d: ['Аурат, руки, суджуд, сидение', 'Әурет, қол, сәжде, отыру'], i: [
        ['Аурат — всё тело, кроме лица, кистей и ступней.', 'Әуреті — беттен, қолдың басынан және табаннан басқа бүкіл дене.', '77', 'cond:shurut'],
        ['В начальном такбире руки поднимают до плеч.', 'Бастапқы тәкбірде қол иыққа дейін көтеріледі.', '84', 'howto:sunan'],
        ['Кисти при этом остаются под одеждой, их не вынимают из рукавов или накидки.', 'Бұл кезде қолдың басы киім астында қалады, жеңнен не жамылғыдан шығарылмайды.', '88', 'howto:mustahabb'],
        ['Руки кладут на грудь: правую на левую, не обхватывая.', 'Қол кеудеге қойылады: оңы солының үстіне, орамай.', '84', 'howto:sunan'],
        ['В поясном поклоне руки держат у боков.', 'Рүкүғта қол бүйірге жақын ұсталады.', '85', 'howto:sunan'],
        ['В земном поклоне прижимают живот к бёдрам.', 'Сәждеде іш санға жақындатылады.', '86', 'howto:sunan'],
        ['Сидят на полу, выводя ступни вправо.', 'Жерге отырып, аяқ оң жаққа шығарылады.', '86–87', 'howto:sunan'],
        ['Если кто-то проходит перед вами в намазе — остановите жестом или хлопком, голос не повышайте.', 'Намазда алдыңыздан біреу өтсе — ишарамен немесе алақан соғып тоқтатыңыз, дауыс көтермеңіз.', '111', 'jamaa:passing'],
        ['Азан женщины — макрух.', 'Нәзік жандының азан айтуы — мәкрүһ.', '75', 'adhan:makruh']] },
      { id: 'w-jamaa', ic: '🕌', t: ['Джамаат, джума, праздники', 'Жамағат, жұма, айт'], d: ['Что обязательно, а что нет', 'Не міндетті, не міндетті емес'], i: [
        ['Намаз с джамаатом — не сунна для женщины. Но если она помолилась с джамаатом, намаз действителен и ей будет награда.', 'Жамағатпен оқу нәзік жандыға сүннет емес. Бірақ жамағатпен оқыса, намазы жарамды әрі сауап жазылады.', '103', 'jamaa:whom'],
        ['Посещать джамаат в наше время, пишет книга, — макрух, из-за распространения смуты и искушений.', 'Кітаптың жазуынша, осы заманда жамағатқа бару — мәкрүһ, фитнаның жайылғаны себепті.', '106', 'jamaa:makruh'],
        { n: ['Это мнение книги. Часть ханафитских учёных для фетвы берёт дозволенность (Дар аль-Ифта Египта, фетва 11630). Как принято у вас — спросите у имама.', 'Бұл — кітаптың пікірі. Ханафи ғалымдарының бір бөлігі пәтуада рұқсат деген пікірді алады (Мысырдың Дар әл-Ифтасы, 11630-пәтуа). Өз жеріңізде қалай екенін имамнан сұраңыз.'] },
        ['Джамаат из одних женщин — макрух. Если они всё же молятся вместе, та, что ведёт намаз, стоит посреди ряда.', 'Тек нәзік жандылардан құралған жамағат — мәкрүһ. Бәрібір бірге оқыса, имам болғаны саптың ортасында тұрады.', '106', 'jamaa:makruh'],
        ['Вести намаз для мужчин женщина не может.', 'Нәзік жанды ерлерге имам бола алмайды.', '104', 'jamaa:imam'],
        ['В общем намазе женский ряд — позади мужчин и мальчиков.', 'Ортақ намазда нәзік жандылардың сабы ерлер мен ұл балалардың артында болады.', '106', 'jamaa:rows'],
        ['Джума не обязательна: вместо неё дома совершают Зухр.', 'Жұма парыз емес: оның орнына үйде бесін оқылады.', '153', 'jumua:whom'],
        { n: ['Если женщина совершила джума в мечети, Зухр ей уже не нужен (Дар аль-Ифта Египта, фетва 11630).', 'Нәзік жанды жұманы мешітте оқыса, бесінді оқуы керек емес (Мысырдың Дар әл-Ифтасы, 11630-пәтуа).'] },
        ['Намаз двух праздников (‘идов) не обязателен. Но если помолилась вместе с людьми, он действителен.', 'Екі айт намазы міндетті емес. Бірақ халықпен бірге оқыса, намазы жарамды.', '158', 'eid:whom'],
        ['Таравих — подтверждённая сунна, как и для мужчин.', 'Тарауих — ерлердегідей бекітілген сүннет.', '123', 'tarawih:tarawih'],
        ['Такбир ташрика после фарз-намаза говорят и женщины.', 'Парыз намаздан кейінгі тәшриқ тәкбірін нәзік жандылар да айтады.', '161', 'eid:adha']] },
      { id: 'w-hayd', ic: '🌸', t: ['Хайд и нифас', 'Хайыз бен нифас'], d: ['Месячные и послеродовое кровотечение', 'Етеккір және босанғаннан кейінгі қан кету'], i: [
        ['Когда хайд или нифас закончился, гусль обязателен.', 'Хайыз не нифас аяқталғанда ғұсыл алу парыз.', '50', 'ghusl:when'],
        ['Поститься в эти дни нельзя, их потом возмещают.', 'Бұл күндері ораза ұстауға болмайды, кейін қазасы өтеледі.', '191', 'sawm:whom'],
        { n: ['Намазы этих дней не возмещают: ‘Аиша сказала, что им велели восполнять пост, но не велели восполнять намаз.', 'Бұл күндердің намазының қазасы өтелмейді: Айша оларға оразаны өтеу бұйырылғанын, ал намазды өтеу бұйырылмағанын айтты.'], h: 'muslim:335' },
        ['Если хайд начался, когда вы уже постились, день нужно только возместить — искупления нет.', 'Ораза кезінде хайыз басталса, сол күннің тек қазасы өтеледі — кәффарат жоқ.', '201', 'fast:qada'],
        ['Услышав аят суджуда, земной поклон делать не нужно.', 'Сәжде аятын естігенде сәжде жасау керек емес.', '147', 'tilawa:when'],
        ['Начавшийся хайд или нифас прерывает и‘тикаф.', 'Басталған хайыз не нифас иғтикафты бұзады.', '208', 'itikaf:breaks'],
        { n: ['Отдельной главы о хайде в этой книге нет: сроки, необычные выделения и другие подробности здесь не описаны. С таким вопросом обратитесь к знающему человеку.', 'Бұл кітапта хайыз туралы бөлек тарау жоқ: мерзімі, әдеттен тыс қан кету және басқа егжей-тегжейі мұнда жазылмаған. Мұндай сұрақпен білетін адамға жүгініңіз.'] }] },
      { id: 'w-fast', ic: '🌙', t: ['Пост и и‘тикаф', 'Ораза және иғтикаф'], d: ['Беременность, кормление, и‘тикаф дома', 'Жүктілік, емізу, үйдегі иғтикаф'], i: [
        ['Беременной можно не поститься, если пост вредит ей или ребёнку.', 'Жүкті болса, ораза өзіне не баласына зиян етсе, ұстамауға болады.', '204', 'fast:excuse'],
        ['Кормящей — тоже, если пост вредит ей или малышу.', 'Емізетін болса да солай: ораза өзіне не сәбиге зиян етсе.', '204', 'fast:excuse'],
        ['Если прервать пост по такой причине, день только возмещают.', 'Осындай себеппен ораза бұзылса, сол күннің тек қазасы өтеледі.', '201', 'fast:qada'],
        ['И‘тикаф совершают дома, в месте, выбранном для намаза.', 'Иғтикаф үйде, намазға арналған орында жасалады.', '208', 'itikaf:time']] },
      { id: 'w-hajj', ic: '🕋', t: ['Хадж', 'Қажылық'], d: ['Махрам и ихрам', 'Махрам және ихрам'], i: [
        ['Едут с мужем или махрамом — в любом возрасте.', 'Күйеуімен не махрамымен барады — жасы қанша болса да.', '235', 'hajj:whom'],
        ['Во время ‘идды — срока ожидания после развода или смерти мужа — ехать в хадж не обязана.', 'Ғидда кезінде — ажырасқаннан не күйеуі өлгеннен кейінгі күту мерзімінде — қажылыққа бару міндет емес.', '235', 'hajj:whom'],
        ['Одежда в ихраме — какую хочет, но лицо не закрывает тем, что его касается.', 'Ихрамда қалаған киімін киеді, бірақ бетін оған тиіп тұратын нәрсемен жаппайды.', '249', 'jinaya:ihram'],
        ['В ихраме нельзя закрывать лицо и кисти.', 'Ихрамда бет пен қолдың басын жабуға болмайды.', '240', 'hajj:forbidden']] },
      { id: 'w-dying', ic: '🤍', t: ['Прощание с умершим', 'Марқұммен қоштасу'], d: ['Омовение, саван, могила', 'Жуу, кебін, қабір'], i: [
        ['Жена может омыть мужа, если нет мужчины, который это сделает.', 'Жуатын ер адам болмаса, жұбайы күйеуін жуа алады.', '172', 'dying:ghuslhow'],
        ['Саван женщины по сунне — пять частей: лифафа, изар, рубаха, платок, повязка на грудь.', 'Нәзік жандының сүннет бойынша кебіні — бес бөлік: лифафа, изар, көйлек, орамал, кеуде таңғыш.', '174', 'dying:kafantypes'],
        ['Когда женщину кладут в могилу, могилу прикрывают тканью.', 'Нәзік жандыны қабірге қойғанда, қабірді матамен көлегейлейді.', '181', 'janaza:burial'],
        ['Посещать могилы женщинам в наше время, пишет книга, — макрух.', 'Қазіргі заманда нәзік жандылардың зиратқа баруы — мәкрүһ деп жазады кітап.', '182', 'janaza:visit'],
        { n: ['Есть и другой ответ ханафитских учёных: иногда можно — чтобы вспомнить о смерти, в подобающей одежде, без громкого плача и не во время похорон (шейх Юсуф Шаббир, IslamicPortal).', 'Ханафи ғалымдарының басқа жауабы да бар: анда-санда болады — өлімді еске алу үшін, лайықты киіммен, дауыстап жыламай және жерлеу кезінде емес (шейх Юсуф Шаббир, IslamicPortal).'] }] }
    ],
    m: [
      { id: 'm-namaz', ic: '🧎', t: ['Намаз', 'Намаз'], d: ['Аурат, руки, суджуд, сидение', 'Әурет, қол, сәжде, отыру'], i: [
        ['Аурат — от пупка до низа колена: колено входит, пупок — нет.', 'Әуреті — кіндіктен тізенің астына дейін: тізе кіреді, кіндік кірмейді.', '77', 'cond:shurut'],
        ['Перед каждым фарзом азан и икамат — подтверждённая сунна. Икамат говорят и дома, и в пути, и в одиночку.', 'Әр парыздың алдында азан мен қамат — бекітілген сүннет. Қамат үйде де, жолда да, жалғыз оқығанда да айтылады.', '73', 'adhan:what'],
        ['В начальном такбире руки поднимают до ушей.', 'Бастапқы тәкбірде қол құлаққа дейін көтеріледі.', '84', 'howto:sunan'],
        ['Кисти при этом вынимают из рукавов или накидки.', 'Бұл кезде қолдың басы жеңнен не жамылғыдан шығарылады.', '88', 'howto:mustahabb'],
        ['Руки складывают ниже пупка: правая на левой, мизинец и большой палец обхватывают запястье.', 'Қол кіндіктен төмен қойылады: оңы солының үстінде, шынашақ пен бас бармақ білезікті орайды.', '84', 'howto:sunan'],
        ['В поясном поклоне руки отводят от боков.', 'Рүкүғта қол бүйірден алшақ ұсталады.', '85', 'howto:sunan'],
        ['В земном поклоне живот не касается бёдер, локти не прижаты к бокам, предплечья не лежат на земле.', 'Сәждеде іш санға тимейді, шынтақ бүйірге қысылмайды, білек жерге жатпайды.', '86', 'howto:sunan'],
        ['Сидят на левой стопе, правая стоит вертикально, пальцами к кибле.', 'Сол табанға отырады, оң табан тік тұрады, саусақтары құбылаға қарайды.', '86–87', 'howto:sunan'],
        ['Если кто-то проходит перед вами в намазе — можно остановить жестом, словами «Субхана-Ллах» или повысив голос в чтении.', 'Намазда алдыңыздан біреу өтсе — ишарамен, «Субханаллаһ» деп немесе қираатты дауыстап оқып тоқтатуға болады.', '111', 'jamaa:passing']] },
      { id: 'm-jamaa', ic: '🕌', t: ['Джамаат', 'Жамағат'], d: ['Обязанность, имам и ряды', 'Міндеті, имам және саптар'], i: [
        ['Пять намазов с джамаатом — подтверждённая сунна, близкая к ваджибу.', 'Бес уақытты жамағатпен оқу — уәжіпке жақын бекітілген сүннет.', '102', 'jamaa:hukm'],
        ['Вести намаз, в котором есть мужчины, может только мужчина.', 'Араларында ер адам бар жамағатқа тек ер адам ғана имам бола алады.', '104', 'jamaa:imam'],
        ['Вы вдвоём с имамом — встаньте справа от него, немного позади.', 'Имаммен екеу болсаңыз — оның оң жағына, сәл артқа тұрыңыз.', '106', 'jamaa:rows'],
        ['Если вас двое и больше, встают позади имама.', 'Екеу не одан көп болсаңыздар, имамның артына тұрасыздар.', '106', 'jamaa:rows'],
        ['Мужские ряды — первые, за ними мальчики, затем женщины.', 'Ерлердің сабы алда, артында ұл балалар, кейін нәзік жандылар.', '106', 'jamaa:rows']] },
      { id: 'm-jumua', ic: '📿', t: ['Джума и праздники', 'Жұма және айт'], d: ['Кому обязательны', 'Кімге міндетті'], i: [
        ['Джума обязательна мужчине. Остальные условия — свобода, жизнь в городе, здоровье и другие — смотрите в книге.', 'Жұма ер адамға парыз. Қалған шарттарын — азаттық, қалада тұру, денсаулық және басқасын — кітаптан қараңыз.', '152', 'jumua:whom'],
        ['Намаз двух праздников (‘идов) обязателен (ваджиб) тем же, кому обязательна джума.', 'Екі айт намазы жұма парыз болатын адамдарға уәжіп.', '158', 'eid:whom']] },
      { id: 'm-fast', ic: '🌙', t: ['И‘тикаф и садака аль-фитр', 'Иғтикаф және пітір садақа'], d: ['Где и за кого', 'Қайда және кім үшін'], i: [
        ['И‘тикаф — только в мечети, где есть имам и муэдзин и совершают джамаат.', 'Иғтикаф — имамы мен азаншысы бар, жамағат оқылатын мешітте ғана.', '208', 'itikaf:time'],
        ['Садаку аль-фитр за жену и взрослых детей в здравом уме отдавать не обязан, но если отдал — засчитано.', 'Жұбайы мен ақыл-есі дұрыс ересек балалары үшін пітір садақа беруге міндетті емес, бірақ берсе — есептеледі.', '213', 'fitr:for']] },
      { id: 'm-hajj', ic: '🕋', t: ['Хадж', 'Қажылық'], d: ['Одежда в ихраме', 'Ихрамдағы киім'], i: [
        ['В ихраме снимают сшитую по телу одежду и надевают несшитую; лучше — изар и рида, две накидки.', 'Ихрамда денеге пішіп тігілген киім шешіледі, тігілмеген киім киіледі; абзалы — изар мен рида, екі жамылғы.', '235', 'hajj:valid'],
        ['Нельзя рубаху, брюки, джуббу, кожаные носки.', 'Көйлек, шалбар, шапан, мәсі киюге болмайды.', '240', 'hajj:forbidden']] },
      { id: 'm-dying', ic: '🤍', t: ['Прощание с умершим', 'Марқұммен қоштасу'], d: ['Омовение, саван, похороны', 'Жуу, кебін, жерлеу'], i: [
        ['Муж не омывает жену. Если нет женщины, он делает ей таяммум через ткань.', 'Күйеуі жұбайын жумайды. Жуатын нәзік жанды болмаса, мата арқылы тәйәммум жасайды.', '172', 'dying:ghuslhow'],
        ['Саван мужчины по сунне — три части: рубаха, изар, лифафа.', 'Ер адамның сүннет бойынша кебіні — үш бөлік: көйлек, изар, лифафа.', '174', 'dying:kafantypes'],
        ['Меньше двух полотен для мужчины — макрух, если есть возможность.', 'Мүмкіндік бола тұра, ер адамға екі матадан аз — мәкрүһ.', '174', 'dying:kafantypes'],
        ['Носилки несут четверо мужчин, каждый проходит с ними сорок шагов.', 'Табытты төрт ер адам көтереді, әрқайсысы онымен қырық қадам жүреді.', '180', 'janaza:carry'],
        ['Посещать могилы мужчинам желательно.', 'Ер адамдарға зиратқа бару — мұстахаб.', '182', 'janaza:visit']] }
    ]
  };
  function mwBlocks() {
    var L = kk() ? 1 : 0;
    return MW[S.who].map(function (c) {
      var n = c.i.filter(function (x) { return !x.n; }).length;
      return { id: c.id, ic: c.ic, t: c.t[L], d: c.d[L] + '\u200E · ' + n, body: '<ul class="fq-list fq-mw">' + c.i.map(function (x) {
        if (x.n) return '<li class="nt"><small>' + T('Примечание', 'Ескертпе') + '</small><span class="d">' + esc(x.n[L]) + '</span>' + (x.h ? ' <button type="button" class="fq-bk" data-hd="' + x.h + '">' + T('Муслим 335', 'Мүслім 335') + '</button>' : '') + '</li>';
        return '<li><span class="d">' + esc(x[L]) + '</span> <button type="button" class="fq-bk" data-bk="' + x[3] + '" aria-label="' + T('Открыть в книге, страница ', 'Кітаптан ашу, бет ') + x[2] + '">📖 ' + (L ? x[2] + '-б.' : 'с. ' + x[2]) + '</button></li>';
      }).join('') + '</ul>' };
    });
  }
  // открыть вкладку «Книга» на нужном параграфе; кнопка «Назад» телефона возвращает сюда
  function openInBook(id) {
    var y = window.scrollY; show('book');
    var t0 = Date.now(), go = function () {
      if (S.tab !== 'book') return; var d = $('fq-book').querySelector('details[data-id="' + id + '"]');
      if (!d) { if (Date.now() - t0 < 15000) setTimeout(go, 120); return; }
      var fi = $('fq-book').querySelector('.fb-find'); if (fi && fi.value) { fi.value = ''; fi.dispatchEvent(new Event('input')); }
      d.closest('.fb-chap').open = true; d.open = true; d.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70);
      var o = $('fq-ret'); if (o) o.remove();
      var b = document.createElement('button'); b.type = 'button'; b.id = 'fq-ret'; b.className = 'fq-ret'; b.textContent = '← ' + (S.who === 'w' ? T('К разделу «Для женщин»', '«Нәзік жандыларға» бөліміне') : T('К разделу «Для мужчин»', '«Ер адамдарға» бөліміне'));
      b.onclick = function () { show('rules'); window.scrollTo(0, y); }; document.body.appendChild(b);
    }; go();
  }
  function isDone(part, id) { return !!(S.done[part] && S.done[part][id]); }
  function renderRules() {
    var el = $('fq-rules'), part = S.part, L = kk() ? 1 : 0;
    var blocks = blocksOf(part), nDone = blocks.filter(function (b) { return isDone(part, b.id); }).length;
    var open = {}; el.querySelectorAll('details[open]').forEach(function (d) { open[d.getAttribute('data-id')] = 1; });
    var h = '<div class="fq-seg">' +
      '<button type="button" data-part="namaz" class="' + (part === 'namaz' ? 'on' : '') + '"><i>🧎</i>' + T('Намаз', 'Намаз') + '</button>' +
      '<button type="button" data-part="taharah" class="' + (part === 'taharah' ? 'on' : '') + '"><i>💧</i>' + T('Очищение', 'Тазалық') + '</button>' +
      '<button type="button" data-part="mw" class="' + (part === 'mw' ? 'on' : '') + '"><i>👥</i>' + T('Кому что', 'Кімге не') + '</button></div>';
    if (part === 'mw') h += '<div class="fq-chips fq-who">' + [['m', 'Для мужчин', 'Ер адамдарға'], ['w', 'Для женщин', 'Нәзік жандыларға']].map(function (x) { return '<button type="button" data-who="' + x[0] + '" aria-pressed="' + (S.who === x[0]) + '" class="' + (S.who === x[0] ? 'on' : '') + '">' + x[L + 1] + '</button>'; }).join('') + '</div>' +
      '<p class="fq-hint">' + T('Здесь отличия, о которых пишет книга. Нажмите на страницу — откроется это место в книге.', 'Мұнда кітапта жазылған айырмашылықтар. Бетті басыңыз — кітаптағы сол жері ашылады.') + '</p>';
    else {
    h += '<input id="fq-q" class="fq-search" type="search" autocomplete="off" value="' + esc(S.q) + '" placeholder="' + T('Что если… (кровь, забыл, носки)', 'Егер… (қан, ұмытты, мәсі)') + '">';
    h += '<div class="fq-hint">' + T('Напишите ситуацию — покажем, что сказано в книге.', 'Жағдайды жазыңыз — кітапта не делінгенін көрсетеміз.') + '</div>';
    }
    h += '<div id="fq-results"></div><div id="fq-blocks">';
    h += '<div class="fq-prog"><div class="fq-prog-top"><span>' + T('Изучено', 'Үйренілді') + '</span><span>' + nDone + ' / ' + blocks.length + '</span></div><div class="fq-bar"><i style="width:' + Math.round(nDone / blocks.length * 100) + '%"></i></div></div>';
    h += blocks.map(function (b) {
      var dn = isDone(part, b.id);
      return '<details class="fq-card' + (dn ? ' done' : '') + '" data-id="' + b.id + '"' + (open[b.id] ? ' open' : '') + '><summary><span class="ic">' + b.ic + '</span><span class="tt"><b>' + esc(b.t) + '</b><small>' + esc(b.d) + '</small></span><span class="ch">›</span></summary>' +
        '<div class="fq-body">' + b.body + '<button type="button" class="fq-done-btn' + (dn ? ' on' : '') + '" data-done="' + b.id + '">' + (dn ? T('✓ Изучено', '✓ Үйренілді') : T('Отметить изученным', 'Үйренілді деп белгілеу')) + '</button></div></details>';
    }).join('');
    var src = part !== 'taharah' ? (L ? HANAFI_SALAH_BOOK.sourceKk : HANAFI_SALAH_BOOK.source) : TAHARAH_BOOK.src[L];
    h += '<div class="fq-src">📚 ' + T('Источник: ', 'Дереккөз: ') + esc(src) + '. ' + T('Если сомневаетесь — уточните у знающего человека.', 'Күмән болса — білетін адамнан сұраңыз.') + '</div></div>';
    el.innerHTML = h;
    el.querySelectorAll('[data-part]').forEach(function (b) { b.addEventListener('click', function () { S.part = b.getAttribute('data-part'); LS.set('fiqh_part', S.part); renderRules(); window.scrollTo(0, 0); }); });
    // раскрытые группы не должны закрываться при перерисовке (смена языка, «Изучено»)
    el.querySelectorAll('.fq-grp').forEach(function (d) { if (open[d.getAttribute('data-id')]) d.open = true; });
    el.querySelectorAll('[data-all]').forEach(function (b) {
      var gs = b.parentNode.querySelectorAll('.fq-grp'), all = function () { return Array.prototype.every.call(gs, function (d) { return d.open; }); };
      var lbl = function () { b.textContent = all() ? T('Свернуть всё', 'Барлығын жабу') : T('Развернуть всё', 'Барлығын ашу'); };
      gs.forEach(function (d) { d.addEventListener('toggle', lbl); }); lbl();
      b.addEventListener('click', function () { var o = !all(); gs.forEach(function (d) { d.open = o; }); lbl(); });
    });
    el.querySelectorAll('[data-done]').forEach(function (b) { b.addEventListener('click', function () {
      var id = b.getAttribute('data-done'); S.done[part] = S.done[part] || {};
      if (S.done[part][id]) delete S.done[part][id]; else { S.done[part][id] = Date.now(); var d = b.closest('.fq-card'); if (d) d.open = false; }
      LS.set('fiqh_done', S.done); renderRules();
    }); });
    el.querySelectorAll('[data-who]').forEach(function (b) { b.addEventListener('click', function () { S.who = b.getAttribute('data-who'); LS.set('fiqh_who', S.who); renderRules(); }); });
    el.querySelectorAll('[data-bk]').forEach(function (b) { b.addEventListener('click', function () { openInBook(b.getAttribute('data-bk')); }); });
    el.querySelectorAll('[data-hd]').forEach(function (b) { b.addEventListener('click', function () { var a = b.getAttribute('data-hd').split(':'); openHadith(a[0], a[1]); }); });
    var qi = $('fq-q'); if (!qi) return;
    qi.addEventListener('input', function () { S.q = qi.value; renderResults(); });
    renderResults();
  }
  var NAMAZ_CATS = { salah: 1, sahw: 1 };
  function renderResults() {
    var box = $('fq-results'), blocks = $('fq-blocks'), q = S.q.trim(), L = kk() ? 1 : 0;
    if (q.length < 2) { box.innerHTML = ''; blocks.hidden = false; return; }
    blocks.hidden = true;
    var res = wiSearch(q, 'all').filter(function (o) { return S.part === 'namaz' ? NAMAZ_CATS[o.cat] : !NAMAZ_CATS[o.cat]; });
    var other = res.length ? 0 : wiSearch(q, 'all').length;
    var cat = {}; (typeof WI_CATS !== 'undefined' ? WI_CATS : []).forEach(function (c) { cat[c.id] = c; });
    box.innerHTML = (res.length ? '<div class="fq-hint">' + T('Найдено: ', 'Табылды: ') + res.length + '</div>' : '<div class="fq-empty">' + T('Ничего не нашлось. Попробуйте другое слово.', 'Ештеңе табылмады. Басқа сөзбен көріңіз.') + (other ? '<br>' + T('Есть совпадения во вкладке «' + (S.part === 'namaz' ? 'Очищение' : 'Намаз') + '» — ' + other + '.', '«' + (S.part === 'namaz' ? 'Тазалық' : 'Намаз') + '» бөлімінде ' + other + ' сәйкестік бар.') : '') + '</div>') +
      res.slice(0, 40).map(function (o) {
        var c = cat[o.cat];
        return '<div class="fq-res" style="border-left-color:' + o.c + '"><div class="v" style="color:' + o.c + '">' + (c ? c.ic + ' ' + esc(L ? c.tk : c.t) + ' · ' : '') + esc(o.v[L]) + '</div><div class="q">' + esc(o.q[L] || o.q[0]) + '</div>' + (o.a[L] ? '<div class="a">' + esc(o.a[L]) + '</div>' : '') + (o.p ? '<div class="a">📖 ' + (L ? o.p + '-б.' : 'с. ' + o.p) + '</div>' : '') + '</div>';
      }).join('');
  }

  // ===== Тест =====
  var GAPS = [1, 3, 7], DAY = 86400000;
  function rng(seed) { var a = seed >>> 0; var f = function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.get = function () { return a; }; f.put = function (v) { a = v; }; return f; }
  // один вопрос — сразу на двух языках: тот же генератор, то же состояние случайности
  function genBoth(gen, type, cfg, r, ctx) {
    var st = r.get(), save = { u: new Set(ctx.usedKeys), rk: ctx.recentKeys.slice(), lk: ctx.lastKind, lt: ctx.lastKindTh };
    S.force = 'ru'; var a = null; try { a = gen(type, cfg, r, ctx); } catch (e) { a = null; }
    var st2 = r.get(); r.put(st); ctx.usedKeys = new Set(save.u); ctx.recentKeys = save.rk.slice(); ctx.lastKind = save.lk; ctx.lastKindTh = save.lt;
    S.force = 'kk'; var b = null; try { b = gen(type, cfg, r, ctx); } catch (e) { b = null; }
    S.force = null; r.put(st2);
    if (!a || !b || a.id !== b.id) return null;
    if (a.kind === 'choice' && (!a.opts || !b.opts || a.opts.length !== b.opts.length || a.opts.length < 2)) return null;
    return { id: a.id, key: a.key, sk: a.sk, topic: a.topic, kind: a.kind, ru: a, kk: b };
  }
  function build(cfg, seed) {
    var r = rng(seed), ctx = { book: HANAFI_SALAH_BOOK, usedKeys: new Set(), recentKeys: [], lastKind: null };
    var topics = cfg.topic === 'all' ? ['salah', 'salah', 'taharah'] : [cfg.topic];
    var c2 = { diff: cfg.diff, salahSub: cfg.subs && cfg.subs.length ? cfg.subs : ['mix'] };
    var out = [], used = {}, fails = 0;
    while (out.length < cfg.count && fails < 120) {
      var tp = topics[Math.floor(r() * topics.length)], ty = r() < 0.7 ? 'choice' : 'tf';
      var q = genBoth(tp === 'salah' ? qzGenSalah : qzGenTaharah, ty, c2, r, ctx);
      if (!q || used[q.id] || (q.key && fails < 60 && ctx.recentKeys.indexOf(q.key) >= 0)) { fails++; continue; }
      used[q.id] = 1; out.push(q); fails = 0;
      if (q.key) { ctx.usedKeys.add(q.key); ctx.recentKeys.push(q.key); if (ctx.recentKeys.length > 3) ctx.recentKeys.shift(); }
      if (q.topic === 'salah') ctx.lastKind = q.sk;
    }
    return out;
  }
  function mists() { var a = LS.get('fiqh_mistakes', []); return Array.isArray(a) ? a : []; }
  function saveMists(a) { LS.set('fiqh_mistakes', a.slice(-300)); }
  function mistWrong(q) { var a = mists(), m = a.find(function (x) { return x.id === q.id; }); if (m) { m.step = 0; m.due = Date.now() + DAY; m.rev = false; } else a.push({ id: q.id, q: q, step: 0, due: Date.now() + DAY, at: Date.now() }); saveMists(a); }
  function mistRight(id) { var a = mists(), m = a.find(function (x) { return x.id === id; }); if (!m) return; m.step = (m.step || 0) + 1; if (m.step >= GAPS.length) m.rev = true; else m.due = Date.now() + GAPS[m.step] * DAY; saveMists(a); }
  function mistDue() { var now = Date.now(); return mists().filter(function (m) { return !m.rev && (m.due || 0) <= now; }); }
  function mistOpen() { return mists().filter(function (m) { return !m.rev; }); }
  function Q(q) { return q[S.lang] || q.ru; }

  function renderTest() {
    var el = $('fq-test');
    if (S.run && S.run.i < S.run.qs.length) return renderQ();
    if (S.run) return renderResult();
    if (S.mistOpen) return renderMists();
    var c = S.cfg, L = kk() ? 1 : 0;
    var chip = function (grp, v, t, on) { return '<button type="button" data-' + grp + '="' + v + '" class="' + (on ? 'on' : '') + '">' + t + '</button>'; };
    var h = '<div class="fq-lbl">' + T('Тема', 'Тақырып') + '</div><div class="fq-chips">' +
      chip('topic', 'all', T('🔀 Всё', '🔀 Барлығы'), c.topic === 'all') + chip('topic', 'salah', '🧎 ' + T('Намаз', 'Намаз'), c.topic === 'salah') + chip('topic', 'taharah', '💧 ' + T('Очищение', 'Тазалық'), c.topic === 'taharah') + '</div>';
    if (c.topic === 'salah') {
      h += '<div class="fq-lbl">' + T('О чём вопросы (можно несколько)', 'Сұрақтар не туралы (бірнешеуін таңдауға болады)') + '</div><div class="fq-chips">' +
        QZ_SALAH_SUB.map(function (s) { return chip('sub', s[0], esc(s[L + 1]), c.subs.indexOf(s[0]) >= 0); }).join('') + '</div>';
    }
    h += '<div class="fq-lbl">' + T('Сложность', 'Күрделілік') + '</div><div class="fq-chips">' +
      chip('diff', 'easy', T('Лёгкая', 'Жеңіл'), c.diff === 'easy') + chip('diff', 'mid', T('Средняя', 'Орташа'), c.diff === 'mid') + chip('diff', 'hard', T('Сложная', 'Күрделі'), c.diff === 'hard') + '</div>';
    h += '<div class="fq-hint">' + ({ easy: T('до 3 вариантов, без ловушек', '3 нұсқаға дейін, тұзақсыз'), mid: T('до 5 вариантов, есть похожие ответы', '5 нұсқаға дейін, ұқсас жауаптар бар'), hard: T('до 8 вариантов, ситуации и ловушки', '8 нұсқаға дейін, жағдайлар мен тұзақтар') })[c.diff] + '</div>';
    h += '<div class="fq-lbl">' + T('Сколько вопросов', 'Неше сұрақ') + '</div><div class="fq-chips">' + [10, 20, 30].map(function (n) { return chip('count', n, n, c.count === n); }).join('') + '</div>';
    h += '<div style="height:0.8rem"></div><button type="button" class="fq-btn" id="fq-start">▶ ' + T('Начать тест', 'Тестті бастау') + '</button>';
    var due = mistDue().length, all = mistOpen().length;
    h += '<button type="button" class="fq-btn sec" id="fq-mist">📝 ' + T('Мои ошибки', 'Менің қателерім') + (all ? ' · ' + all : '') + (due ? ' · ' + T('сегодня ', 'бүгін ') + due : '') + '</button>';
    h += '<div class="fq-src">' + T('Вопросы составляются из правил вкладки «Правила» — по книге «Аль-Фикх аль-Муяссар». После каждого ответа показано правило и страница. Ошибки возвращаются через 1, 3 и 7 дней.', 'Сұрақтар «Ережелер» бөліміндегі ережелерден құрастырылады — «Әл-Фиқһ әл-Муяссар» кітабы бойынша. Әр жауаптан кейін ереже мен беті көрсетіледі. Қателер 1, 3 және 7 күннен кейін қайталанады.') + '</div>';
    el.innerHTML = h;
    var setC = function () { LS.set('fiqh_cfg', S.cfg); renderTest(); };
    el.querySelectorAll('[data-topic]').forEach(function (b) { b.onclick = function () { c.topic = b.getAttribute('data-topic'); setC(); }; });
    el.querySelectorAll('[data-diff]').forEach(function (b) { b.onclick = function () { c.diff = b.getAttribute('data-diff'); setC(); }; });
    el.querySelectorAll('[data-count]').forEach(function (b) { b.onclick = function () { c.count = +b.getAttribute('data-count'); setC(); }; });
    el.querySelectorAll('[data-sub]').forEach(function (b) { b.onclick = function () {
      var v = b.getAttribute('data-sub');
      if (v === 'mix') c.subs = ['mix'];
      else { c.subs = c.subs.filter(function (x) { return x !== 'mix'; }); var i = c.subs.indexOf(v); if (i >= 0) c.subs.splice(i, 1); else c.subs.push(v); if (!c.subs.length) c.subs = ['mix']; }
      setC();
    }; });
    $('fq-start').onclick = function () {
      var qs = build(S.cfg, (Date.now() ^ (Math.random() * 1e9)) >>> 0);
      if (!qs.length) { toast(T('Не получилось составить вопросы — выберите другие темы.', 'Сұрақ құрастыру мүмкін болмады — басқа тақырып таңдаңыз.')); return; }
      if (qs.length < S.cfg.count) toast(T('Получилось вопросов: ', 'Шыққан сұрақ саны: ') + qs.length);
      S.run = { qs: qs, i: 0, ans: [], mist: false }; renderTest(); window.scrollTo(0, 0);
    };
    $('fq-mist').onclick = function () { S.mistOpen = true; renderTest(); window.scrollTo(0, 0); };
  }
  function renderQ() {
    var el = $('fq-test'), R = S.run, it = R.qs[R.i], q = Q(it), a = R.ans[R.i], L = kk() ? 1 : 0;
    var h = '<div class="fq-qtop"><span>' + (R.mist ? '📝 ' + T('Ошибки', 'Қателер') + ' · ' : '') + T('Вопрос ', 'Сұрақ ') + (R.i + 1) + ' / ' + R.qs.length + '</span><button type="button" class="fq-x" id="fq-quit">✕ ' + T('Выйти', 'Шығу') + '</button></div>';
    h += '<div class="fq-bar"><i style="width:' + Math.round(R.i / R.qs.length * 100) + '%"></i></div>';
    h += '<div class="fq-q">' + esc(q.q) + '</div>';
    if (it.kind === 'tf') {
      var tfB = function (v, t) { var cls = ''; if (a) { if (v === q.truth) cls = 'ok'; else if (a.pick === v) cls = 'bad'; } return '<button type="button" data-tf="' + (v ? 1 : 0) + '" class="' + cls + '"' + (a ? ' disabled' : '') + '>' + t + '</button>'; };
      h += '<div class="fq-opts tf">' + tfB(true, T('Верно', 'Дұрыс')) + tfB(false, T('Неверно', 'Қате')) + '</div>';
    } else {
      h += '<div class="fq-opts">' + q.opts.map(function (o, i) { var cls = ''; if (a) { if (o.ok) cls = 'ok'; else if (a.pick === i) cls = 'bad'; } return '<button type="button" data-op="' + i + '" class="' + cls + '"' + (a ? ' disabled' : '') + '>' + esc(o.t) + '</button>'; }).join('') + '</div>';
    }
    if (a) {
      h += '<div class="fq-fb"><div class="h ' + (a.ok ? 'ok' : 'bad') + '">' + (a.ok ? T('✅ Верно', '✅ Дұрыс') : T('❌ Неверно', '❌ Қате')) + '</div>' +
        (a.ok ? '' : '<div>' + T('Правильно: ', 'Дұрысы: ') + '<b>' + esc(q.correctText) + '</b></div>') + (q.expl ? '<div class="e">📖 ' + esc(q.expl) + '</div>' : '') + '</div>';
      h += '<button type="button" class="fq-btn" id="fq-next" style="margin-top:0.8rem">' + (R.i + 1 < R.qs.length ? T('Далее →', 'Келесі →') : T('Результат', 'Нәтиже')) + '</button>';
    }
    el.innerHTML = h;
    var answer = function (ok, pick) {
      R.ans[R.i] = { ok: ok, pick: pick };
      if (ok) { if (R.mist) mistRight(it.id); } else mistWrong(it);
      renderQ();
    };
    el.querySelectorAll('[data-op]').forEach(function (b) { b.onclick = function () { var i = +b.getAttribute('data-op'); answer(!!q.opts[i].ok, i); }; });
    el.querySelectorAll('[data-tf]').forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-tf') === '1'; answer(v === q.truth, v); }; });
    var nx = $('fq-next'); if (nx) { nx.onclick = function () { R.i++; renderTest(); window.scrollTo(0, 0); }; try { nx.focus({ preventScroll: true }); } catch (e) {} }
    $('fq-quit').onclick = function () { if (R.ans.filter(Boolean).length && !confirm(T('Выйти из теста? Ответы не сохранятся (ошибки уже в «Моих ошибках»).', 'Тесттен шығасыз ба? Жауаптар сақталмайды (қателер «Менің қателерімде» қалады).'))) return; S.run = null; renderTest(); };
  }
  function renderResult() {
    var el = $('fq-test'), R = S.run, ok = R.ans.filter(function (a) { return a && a.ok; }).length, n = R.qs.length, pct = Math.round(ok / n * 100);
    var msg = pct === 100 ? T('Машаа-Ллах! Без ошибок.', 'Машаллаһ! Қатесіз.') : pct >= 80 ? T('Хорошо! Ещё чуть-чуть.', 'Жақсы! Сәл ғана қалды.') : pct >= 50 ? T('Неплохо. Повторите правила и ошибки.', 'Жаман емес. Ережелер мен қателерді қайталаңыз.') : T('Стоит перечитать правила во вкладке «Правила».', '«Ережелер» бөлімін қайта оқып шыққан жөн.');
    var h = '<div class="fq-score">' + ok + ' / ' + n + '</div><div style="text-align:center;color:var(--muted);margin-bottom:0.9rem">' + pct + '% · ' + msg + '</div>';
    var wrong = R.qs.map(function (q, i) { return { q: q, a: R.ans[i] }; }).filter(function (x) { return x.a && !x.a.ok; });
    if (wrong.length) h += '<div class="fq-lbl">' + T('Где ошиблись', 'Қай жерде қателестіңіз') + '</div>' + wrong.map(function (x) { var q = Q(x.q); return '<div class="fq-mist"><div>' + esc(q.q) + '</div><div class="r">✓ ' + esc(q.correctText) + '</div>' + (q.expl ? '<div class="m"><span>📖 ' + esc(q.expl) + '</span></div>' : '') + '</div>'; }).join('');
    h += '<button type="button" class="fq-btn" id="fq-again">↻ ' + T('Ещё тест', 'Тағы тест') + '</button>';
    if (mistOpen().length) h += '<button type="button" class="fq-btn sec" id="fq-tomist">📝 ' + T('Мои ошибки', 'Менің қателерім') + ' · ' + mistOpen().length + '</button>';
    el.innerHTML = h;
    $('fq-again').onclick = function () { var wasM = R.mist; S.run = null; if (wasM) S.mistOpen = true; renderTest(); window.scrollTo(0, 0); };
    var tm = $('fq-tomist'); if (tm) tm.onclick = function () { S.run = null; S.mistOpen = true; renderTest(); window.scrollTo(0, 0); };
  }
  function renderMists() {
    var el = $('fq-test'), all = mistOpen(), due = mistDue(), done = mists().filter(function (m) { return m.rev; }).length;
    var h = '<div class="fq-qtop"><b style="color:var(--text);font-size:1.05rem">📝 ' + T('Мои ошибки', 'Менің қателерім') + '</b><button type="button" class="fq-x" id="fq-back">← ' + T('Назад', 'Артқа') + '</button></div>';
    h += '<div class="fq-hint">' + T('Ошибка возвращается через 1, 3 и 7 дней. Ответили верно три раза подряд — она разобрана.', 'Қате 1, 3 және 7 күннен кейін қайталанады. Үш рет қатарынан дұрыс жауап берсеңіз — талданды.') + (done ? ' ' + T('Разобрано: ', 'Талданды: ') + done + '.' : '') + '</div>';
    if (!all.length) h += '<div class="fq-empty">' + T('Ошибок нет. После неверного ответа в тесте вопрос попадёт сюда.', 'Қате жоқ. Тестте қате жауап берсеңіз, сұрақ осында түседі.') + '</div>';
    else {
      h += '<button type="button" class="fq-btn" id="fq-due"' + (due.length ? '' : ' disabled') + '>▶ ' + T('Повторить сегодня', 'Бүгін қайталау') + ' (' + due.length + ')</button>';
      h += '<button type="button" class="fq-btn sec" id="fq-allm">↻ ' + T('Повторить все', 'Барлығын қайталау') + ' (' + all.length + ')</button>';
      h += all.slice().reverse().map(function (m) {
        var q = Q(m.q), d = Math.max(0, Math.ceil(((m.due || 0) - Date.now()) / DAY));
        return '<div class="fq-mist"><div>' + esc(q.q) + '</div><div class="r">✓ ' + esc(q.correctText) + '</div><div class="m"><span>' + (d ? T('повтор через ', 'қайталау: ') + d + T(' дн.', ' күннен кейін') : T('пора повторить', 'қайталау уақыты')) + ' · ' + T('шаг ', 'қадам ') + ((m.step || 0) + 1) + '/3</span><button type="button" data-rm="' + esc(m.id) + '">' + T('Убрать', 'Алып тастау') + '</button></div></div>';
      }).join('');
    }
    el.innerHTML = h;
    $('fq-back').onclick = function () { S.mistOpen = false; renderTest(); };
    var go = function (list) { var qs = list.map(function (m) { return m.q; }); for (var i = qs.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = qs[i]; qs[i] = qs[j]; qs[j] = t; } S.mistOpen = false; S.run = { qs: qs.slice(0, 30), i: 0, ans: [], mist: true }; renderTest(); window.scrollTo(0, 0); };
    var bd = $('fq-due'); if (bd) bd.onclick = function () { go(due); };
    var ba = $('fq-allm'); if (ba) ba.onclick = function () { go(all); };
    el.querySelectorAll('[data-rm]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-rm'); saveMists(mists().filter(function (m) { return m.id !== id; })); renderMists(); }; });
  }

  // ===== Книга ===== (../data-fiqh-book.js и ../data-hadith-full.js — общие с сайтом, грузятся при первом открытии)
  var loading = {};
  function load(file, name) {
    if (window[name]) return Promise.resolve(window[name]);
    if (loading[name]) return loading[name];
    loading[name] = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = '../' + file;
      s.onload = function () { delete loading[name]; if (window[name]) res(window[name]); else rej(new Error('empty')); };
      s.onerror = function () { delete loading[name]; rej(new Error('load')); };
      document.head.appendChild(s);
    });
    return loading[name];
  }
  function renderBook() {
    var el = $('fq-book');
    if (window.FIQH_BOOK) { window.FIQH_BOOK.render(el, { kk: kk(), onHadith: openHadith }); return; }
    el.innerHTML = '<div class="fq-empty">' + T('Загрузка…', 'Жүктелуде…') + '</div>';
    load('data-fiqh-book.js', 'FIQH_BOOK').then(renderBook).catch(function () {
      el.innerHTML = '<div class="fq-empty">' + T('Книга не загрузилась. Проверьте интернет.', 'Кітап жүктелмеді. Интернетті тексеріңіз.') + '</div><button type="button" class="fq-btn">' + T('Ещё раз', 'Қайталау') + '</button>';
      el.querySelector('button').onclick = renderBook;
    });
  }
  var GRADE = { 'Sahih': ['сахих (достоверный)', 'сахих (сенімді)'], 'Hasan': ['хасан (хороший)', 'хасан (жақсы)'], 'Hasan Sahih': ['хасан сахих', 'хасан сахих'], 'Daif': ['даиф (слабый)', 'дағиф (әлсіз)'],
    'Mawdu': ['мауду (выдуманный)', 'мәуду (ойдан шығарылған)'], 'Isnaad Sahih': ['иснад сахих', 'иснады сахих'], 'Isnaad Hasan': ['иснад хасан', 'иснады хасан'], 'Sahih Muslim': ['сахих (есть у Муслима)', 'сахих (Муслимде бар)'] };
  var popKey = null, popFrom = null;
  function openHadith(book, num) {
    popKey = [book, num];
    load('data-hadith-full.js', 'HADITH_FULL').then(function (H) {
      var r = H[book + ':' + num], L = kk() ? 1 : 0; if (!r || !popKey) return;
      var g = (book === 'bukhari' || book === 'muslim') ? T('Сахих — хадис из «Сахиха», отдельная оценка не нужна.', 'Сахих — «Сахих» жинағынан, бағалау қажет емес.')
        : T('Оценки: ', 'Бағалар: ') + (r.gr || []).map(function (x) { var v = x[1].replace(/\s*\(.*$/, ''); return (window.HADITH_FULL_GRADERS[x[0]] || [x[0], x[0]])[L] + ' — ' + (GRADE[v] || [v, v])[L]; }).join('; ');
      var note = L ? r.noteKk : r.note;
      $('fq-pop-t').textContent = (window.HADITH_FULL_BOOKS[book] || [book, book])[L] + ', № ' + num;
      $('fq-pop-b').innerHTML = '<div class="tr">' + esc(L ? r.kk : r.ru) + '</div>' + (note ? '<div class="fq-note">' + esc(note) + '</div>' : '') + '<div class="fq-hint">' + esc(g) + '</div>' +
        '<div class="fq-sub">' + T('Арабский текст с цепочкой передатчиков', 'Жеткізушілер тізбегімен арабша мәтін') + '</div><div class="ar" lang="ar" dir="rtl">' + esc(r.ar) + '</div>' +
        '<div class="fq-hint">' + (L ? 'Қазақша — сайттың арабшадан аудармасы.' : r.src === 'site' ? 'Перевод сайта с арабского (сверен с английским переводом sunnah.com).' : r.src === 'site-ru' ? 'Перевод сайта с арабского (сверен с общедоступным русским переводом).' : 'Общедоступный русский перевод, сверен с арабским оригиналом.') + '</div>' +
        '<a class="fq-btn sec" style="text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://sunnah.com/' + book + ':' + num + '">' + T('Открыть на sunnah.com', 'sunnah.com сайтында ашу') + '</a>';
      var p = $('fq-pop'); if (p.hidden) popFrom = document.activeElement;
      p.hidden = false; p.querySelector('.fq-pop-box').scrollTop = 0; $('fq-pop-x').setAttribute('aria-label', T('Закрыть', 'Жабу')); $('fq-pop-x').focus();
    }).catch(function () { toast(T('Хадис не загрузился. Проверьте интернет.', 'Хадис жүктелмеді. Интернетті тексеріңіз.')); });
  }
  function closeHadith() { popKey = null; $('fq-pop').hidden = true; if (popFrom && popFrom.focus) popFrom.focus({ preventScroll: true }); popFrom = null; }

  // ===== Вид: тема и размер текста ===== (7.157; темы — те же, что на сайте; окно общее с хадисами: «назад» в приложении закрывает и его)
  var THEMES = [['light', 'Светлая', 'Жарық'], ['parch', 'Пергамент', 'Пергамент'], ['sky', 'Небо', 'Аспан'], ['dusk', 'Сумерки', 'Іңір'], ['dark', 'Тёмная', 'Қараңғы'], ['navy', 'Индиго', 'Индиго'], ['coffee', 'Кофе', 'Кофе'], ['black', 'Чёрная', 'Қара'], ['hic', 'Контраст', 'Контраст']];
  var LIGHT = { light: 1, parch: 1, sky: 1 }, SIZES = [90, 100, 112, 125, 140];
  function sizeOf(k) { var v = +LS.get(k, 100); return SIZES.indexOf(v) >= 0 ? v : 100; }
  function applyLook() {
    var h = document.documentElement, t = h.getAttribute('data-theme');
    h.style.fontSize = sizeOf('fiqh_fs') + '%'; h.style.setProperty('--ar-scale', String(sizeOf('fiqh_ar') / 100));
    var c = getComputedStyle(h).getPropertyValue('--bg').trim(), m = document.querySelector('meta[name="theme-color"]'); if (m && c) m.content = c;
    // приложение на Android: цвет полос экрана. Первая версия знала только light/dark — ей называем ближайшую
    var A = window.FiqhApp; if (!A) return;
    try { if (A.color) A.color(c, !!LIGHT[t]); else setTimeout(function () { A.theme(LIGHT[t] ? 'light' : 'dark'); }, 60); } catch (e) {}
  }
  function openLook() {
    popKey = null;
    var L = kk() ? 1 : 0, cur = document.documentElement.getAttribute('data-theme');
    var row = function (k, ru, k2, smp) {
      var v = sizeOf(k), i = SIZES.indexOf(v);
      return '<div class="fq-lbl">' + T(ru, k2) + '</div><div class="fq-size"><button type="button" data-sz="' + k + '" data-d="-1"' + (i ? '' : ' disabled') + ' aria-label="' + T('Меньше', 'Кішірейту') + '">−</button><b>' + v + '%</b><button type="button" data-sz="' + k + '" data-d="1"' + (i < SIZES.length - 1 ? '' : ' disabled') + ' aria-label="' + T('Больше', 'Үлкейту') + '">+</button></div>' + smp;
    };
    $('fq-pop-t').textContent = T('Вид', 'Көрініс');
    $('fq-pop-b').innerHTML = row('fiqh_fs', 'Размер текста', 'Мәтін өлшемі', '<div class="fq-smp">' + T('Так будет выглядеть текст правил.', 'Ережелер мәтіні осылай көрінеді.') + '</div>') +
      row('fiqh_ar', 'Размер арабского', 'Араб мәтінінің өлшемі', '<div class="fq-smp ar" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>') +
      '<div class="fq-lbl">' + T('Тема', 'Тақырып') + '</div><div class="fq-themes">' + THEMES.map(function (t) { return '<button type="button" data-theme="' + t[0] + '" data-th="' + t[0] + '" aria-pressed="' + (t[0] === cur) + '" class="' + (t[0] === cur ? 'on' : '') + '"><b>Аа</b><span>' + t[L + 1] + '</span></button>'; }).join('') + '</div>';
    $('fq-pop-b').querySelectorAll('[data-sz]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-sz'), d = b.getAttribute('data-d'); LS.set(k, SIZES[SIZES.indexOf(sizeOf(k)) + +d]); applyLook(); openLook(); var f = $('fq-pop-b').querySelector('[data-sz="' + k + '"][data-d="' + d + '"]'); if (f && !f.disabled) f.focus({ preventScroll: true }); }; });
    $('fq-pop-b').querySelectorAll('[data-th]').forEach(function (b) { b.onclick = function () { var t = b.getAttribute('data-th'); document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('fiqh_theme', t); } catch (e) {} applyLook(); openLook(); var f = $('fq-pop-b').querySelector('[data-th="' + t + '"]'); if (f) f.focus({ preventScroll: true }); }; });
    var p = $('fq-pop'); if (!p.hidden) return;
    popFrom = $('fq-theme'); p.hidden = false; p.querySelector('.fq-pop-box').scrollTop = 0; $('fq-pop-x').setAttribute('aria-label', T('Закрыть', 'Жабу')); $('fq-pop-x').focus();
  }

  // ===== Оболочка =====
  function applyLang() {
    document.documentElement.lang = S.lang;
    $('fq-lang-lbl').textContent = kk() ? 'ҚАЗ' : 'RU';
    $('fq-title').textContent = T('Фикх', 'Фиқһ');
    document.title = T('Фикх', 'Фиқһ');
    $('fq-nav-rules').textContent = T('Правила', 'Ережелер');
    $('fq-nav-test').textContent = T('Тест', 'Тест');
    if ($('fq-nav-book')) $('fq-nav-book').textContent = T('Книга', 'Кітап');
    $('fq-theme').title = T('Вид: тема и размер текста', 'Көрініс: тақырып пен мәтін өлшемі'); $('fq-theme').setAttribute('aria-label', $('fq-theme').title);
  }
  function show(tab) {
    S.tab = tab; var rt = $('fq-ret'); if (rt) rt.remove();
    document.querySelectorAll('.fq-nav [data-tab]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
    $('fq-rules').hidden = tab !== 'rules'; $('fq-test').hidden = tab !== 'test'; if ($('fq-book')) $('fq-book').hidden = tab !== 'book';
    if (tab === 'rules') renderRules(); else if (tab === 'book') renderBook(); else renderTest();
  }
  window.fqStart = function () {
    applyLang();
    document.querySelectorAll('.fq-nav [data-tab]').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-tab')); window.scrollTo(0, 0); }); });
    $('fq-lang').addEventListener('click', function () {
      S.lang = kk() ? 'ru' : 'kk'; try { localStorage.setItem('fiqh_lang', S.lang); } catch (e) {}
      applyLang(); show(S.tab);
    });
    $('fq-theme').addEventListener('click', openLook);
    applyLook(); if (window.FiqhApp && !window.FiqhApp.color) window.addEventListener('load', function () { setTimeout(applyLook, 800); });
    if ($('fq-pop')) {
      $('fq-pop-x').addEventListener('click', closeHadith);
      $('fq-pop').addEventListener('click', function (e) { if (e.target === $('fq-pop')) closeHadith(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('fq-pop').hidden) closeHadith(); });
    }
    show('rules');
    if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {} }
  };
  window._fq = { S: S, groupsOf: groupsOf, namazItems: namazItems, build: build, mists: mists, MW: MW }; // для автотеста
})();

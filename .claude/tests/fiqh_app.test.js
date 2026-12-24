// 7.140: приложение «Фикх» (fiqh/) — открывается без ошибок, правила на ru/kk, тест составляет вопросы на двух языках,
// смена языка в середине теста не оставляет текста другого языка. Плюс сайт: тест «Намаз/Очищение» и «Что если…» работают
// после выноса общего кода в data-fiqh.js. Запуск из корня: node .claude/tests/fiqh_app.test.js
const path=require('path'),fs=require('fs');const APP=process.env.APP_DIR||path.resolve(__dirname,'..','..');const {chromium}=require('playwright');
const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'};
(async()=>{const b=await chromium.launch();let fails=0;const bad=m=>{fails++;console.log('  FAIL '+m);};
 const page=async()=>{const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(/^https?:\/\//,r=>{const u=new URL(r.request().url());if(u.hostname!=='app.local')return r.abort();const f=path.join(APP,decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MT[path.extname(f)]||'application/octet-stream'});});return {p,errs};};
 {const {p,errs}=await page();await p.goto('http://app.local/fiqh/index.html');await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>{const o={};o.namaz=document.querySelectorAll('#fq-rules .fq-card').length;
   o.grp=['wajib','sunan','mustahabb','mufsidat','makruh'].filter(k=>{const g=_fq.groupsOf(k),a=[].concat(...g.map(x=>x.items.map(i=>i.d)));return g.some(x=>/rest$/.test(x.id))||new Set(a).size!==_fq.namazItems(k).length||a.length!==_fq.namazItems(k).length;});o.nopg=['shurut','arkan','wajib','sunan','mustahabb','mufsidat','notNull','makruh','notMakruh'].filter(k=>_fq.namazItems(k).some(x=>!x.p));
   o.q={};[['all','easy'],['salah','hard'],['taharah','mid']].forEach(([t,d])=>{const qs=_fq.build({topic:t,subs:['mix'],diff:d,count:20},99);o.q[t+'/'+d]=qs.length;o.both=(o.both||0)+qs.filter(q=>q.ru&&q.kk&&q.ru.q!==q.kk.q).length;});return o;});
  if(r.grp.length)bad('пункты потеряны или повторяются в группах: '+r.grp);if(r.nopg.length)bad('пункты без страницы: '+r.nopg);
  await p.click('#fq-theme');await p.locator('[data-sz=fiqh_fs][data-d="1"]').click();await p.locator('[data-th=navy]').click();{const v=await p.evaluate(()=>[document.documentElement.style.fontSize,getComputedStyle(document.body).backgroundColor,document.querySelector('meta[name=theme-color]').content]);if(v[0]!=='112%'||v[1]!=='rgb(17, 26, 46)'||v[2]!=='#111A2E')bad('тема/размер: '+v);}
  await p.reload();await p.waitForTimeout(500);if(await p.evaluate(()=>document.documentElement.style.fontSize+document.documentElement.dataset.theme)!=='112%navy')bad('тема/размер не сохранились');
  if(r.namaz!==10)bad('блоков «Намаз» '+r.namaz+' вместо 10');Object.keys(r.q).forEach(k=>{if(r.q[k]<20)bad('тест '+k+': вопросов '+r.q[k]+' из 20');});if(r.both<60)bad('вопросов на двух языках '+r.both+' из 60');
  await p.click('[data-part="taharah"]');if(await p.evaluate(()=>document.querySelectorAll('#fq-rules .fq-card').length)!==6)bad('блоков «Очищение» не 6');
  await p.click('[data-tab="test"]');await p.click('#fq-start');await p.locator('.fq-opts button').first().click();await p.click('#fq-lang');await p.waitForTimeout(200);
  const t=await p.evaluate(()=>document.getElementById('fq-test').innerText+' '+document.querySelector('.fq-nav').innerText);
  const ruOnly=(t.match(/\b(Вопрос|Верно|Неверно|Правильно|Выйти|Далее|Правила)\b/g)||[]);if(ruOnly.length)bad('после смены на kk остались русские слова: '+ruOnly.join(', '));
  await p.click('#fq-lang');await p.click('[data-tab="rules"]');await p.click('[data-part="namaz"]');await p.fill('#fq-q','забыл');await p.waitForTimeout(200);if(!(await p.evaluate(()=>document.querySelectorAll('#fq-results .fq-res').length)))bad('поиск «забыл» в «Намазе» пуст');
  // 7.146: вкладка «Книга» — разделы, два языка, страницы, все хадисы есть в data-hadith-full.js и открываются
  await p.click('[data-tab="book"]');await p.waitForSelector('#fq-book details');
  const bk=await p.evaluate(async()=>{const o={bad:[],n:0,secs:0};await new Promise((r,j)=>{const s=document.createElement('script');s.src='../data-hadith-full.js';s.onload=r;s.onerror=j;document.head.appendChild(s);});
   const K=/[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/;const pair=(a,w)=>{if(!a||!a[0]||!a[1])o.bad.push(w+': нет одного из языков');else if(K.test(a[0]))o.bad.push(w+': казахские буквы в русском');};
   FIQH_BOOK.chapters.forEach(c=>{const [p0,p1]=c.p.split('–').map(Number);pair(c.t,c.id);c.secs.forEach(s=>{o.secs++;pair(s.t,s.id);if(!s.ar)o.bad.push(s.id+': нет арабского заголовка');s.b.forEach((x,i)=>{const w=s.id+'#'+i;
    if(x.sub)return pair(x.sub,w);if(x.n)return pair(x.n,w);if(!(x.p>=p0&&x.p<=p1))o.bad.push(w+': страница '+x.p);o.n++;if(x.t)pair(x.t,w);if(x.l)x.l.forEach(y=>pair(y,w));if(x.ay)pair(x.ay.slice(1,3),w);if(x.du)pair(x.du.slice(1),w);if(x.f)pair(x.f,w);if(x.tb&&x.tb.r.some(r=>r.length!==x.tb.h.length))o.bad.push(w+': таблица неровная');if(!(x.t||x.l||x.ay||x.du||x.f||x.tb||x.h))o.bad.push(w+': пустой пункт');if(x.h){pair(x.h,w);x.refs.forEach(r=>{const h=HADITH_FULL[r[0]+':'+r[1]];if(!h||!h.ar||!h.ru||!h.kk)o.bad.push(w+': нет полного текста '+r.join(':'));});}});});});
   o.dom=document.querySelectorAll('#fq-book .fb-sec').length;return o;});
  bk.bad.forEach(bad);if(bk.dom!==bk.secs||bk.secs<176)bad('разделов книги показано '+bk.dom+' из '+bk.secs);
  await p.locator('#fq-book .fb-sec summary').first().click();await p.locator('#fq-book [data-fb-h]').first().click();await p.waitForSelector('#fq-pop:not([hidden])');
  if((await p.evaluate(()=>document.querySelector('#fq-pop .ar').textContent.length))<100)bad('окно хадиса: нет полного арабского текста');await p.click('#fq-pop-x');
  await p.fill('#fq-book .fb-find','самолет');const fr=await p.locator('#fq-book .fb-r').count();if(fr<2)bad('поиск в книге: «самолет» — '+fr);else{await p.locator('#fq-book .fb-r').first().click();if(!(await p.evaluate(()=>{const d=document.querySelector('#fq-book details[data-id="seat:train"]');return d&&d.open&&d.closest('.fb-chap').open;})))bad('поиск в книге: раздел не открылся');}
  await p.click('#fq-lang');const bt=await p.evaluate(()=>document.getElementById('fq-book').textContent+document.querySelector('.fq-nav').textContent);const br=bt.match(/(Прочитано|Источник|Отметить|Нельзя|Можно|Книга|Коран )/g);if(br)bad('книга на kk: остались русские слова '+br.slice(0,4).join(', '));await p.click('#fq-lang');
  if(errs.length)bad('ошибки на странице: '+errs.slice(0,3).join(' | '));}
 {const {p,errs}=await page();await p.goto('http://app.local/index.html');await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>({n:qzBuildQuestions({topics:['salah','taharah'],types:['choice','tf'],diff:'mid',count:20,timer:0,salahSub:['mix']},7).length,wi:wiSearch('кровь','all').length}));
  await p.evaluate(()=>showView('fiqhbook'));await p.waitForSelector('#view-fiqhbook details');await p.locator('#view-fiqhbook .fb-sec summary').first().click();await p.locator('#view-fiqhbook [data-fb-h]').first().click();await p.waitForSelector('#hadith-full-overlay.open');
  if(r.n<20)bad('сайт: тест намаз/очищение — '+r.n+' вопросов');if(!r.wi)bad('сайт: «Что если…» не находит «кровь»');if(errs.length)bad('сайт: ошибки '+errs.slice(0,3).join(' | '));}
 console.log('приложение «Фикх» и общий код: '+(fails?'замечаний '+fails:'ок'));if(fails)process.exitCode=1;await b.close();})();

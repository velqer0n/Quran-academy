// 7.140: приложение «Фикх» (fiqh/) — открывается без ошибок, правила на ru/kk, тест составляет вопросы на двух языках,
// смена языка в середине теста не оставляет текста другого языка. Плюс сайт: тест «Намаз/Очищение» и «Что если…» работают
// после выноса общего кода в data-fiqh.js. Запуск из корня: node .claude/tests/fiqh_app.test.js
const path=require('path'),fs=require('fs');const APP=process.env.APP_DIR||path.resolve(__dirname,'..','..');const {chromium}=require('playwright');
const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'};
(async()=>{const b=await chromium.launch();let fails=0;const bad=m=>{fails++;console.log('  FAIL '+m);};
 const page=async()=>{const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(/^https?:\/\//,r=>{const u=new URL(r.request().url());if(u.hostname!=='app.local')return r.abort();const f=path.join(APP,decodeURIComponent(u.pathname));if(!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:''});r.fulfill({status:200,body:fs.readFileSync(f),contentType:MT[path.extname(f)]||'application/octet-stream'});});return {p,errs};};
 {const {p,errs}=await page();await p.goto('http://app.local/fiqh/index.html');await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>{const o={};o.namaz=document.querySelectorAll('#fq-rules details').length;
   o.q={};[['all','easy'],['salah','hard'],['taharah','mid']].forEach(([t,d])=>{const qs=_fq.build({topic:t,subs:['mix'],diff:d,count:20},99);o.q[t+'/'+d]=qs.length;o.both=(o.both||0)+qs.filter(q=>q.ru&&q.kk&&q.ru.q!==q.kk.q).length;});return o;});
  if(r.namaz!==10)bad('блоков «Намаз» '+r.namaz+' вместо 10');Object.keys(r.q).forEach(k=>{if(r.q[k]<20)bad('тест '+k+': вопросов '+r.q[k]+' из 20');});if(r.both<60)bad('вопросов на двух языках '+r.both+' из 60');
  await p.click('[data-part="taharah"]');if(await p.evaluate(()=>document.querySelectorAll('#fq-rules details').length)!==6)bad('блоков «Очищение» не 6');
  await p.click('[data-tab="test"]');await p.click('#fq-start');await p.locator('.fq-opts button').first().click();await p.click('#fq-lang');await p.waitForTimeout(200);
  const t=await p.evaluate(()=>document.getElementById('fq-test').innerText+' '+document.querySelector('.fq-nav').innerText);
  const ruOnly=(t.match(/\b(Вопрос|Верно|Неверно|Правильно|Выйти|Далее|Правила)\b/g)||[]);if(ruOnly.length)bad('после смены на kk остались русские слова: '+ruOnly.join(', '));
  await p.click('#fq-lang');await p.click('[data-tab="rules"]');await p.click('[data-part="namaz"]');await p.fill('#fq-q','забыл');await p.waitForTimeout(200);if(!(await p.evaluate(()=>document.querySelectorAll('#fq-results .fq-res').length)))bad('поиск «забыл» в «Намазе» пуст');
  if(errs.length)bad('ошибки на странице: '+errs.slice(0,3).join(' | '));}
 {const {p,errs}=await page();await p.goto('http://app.local/index.html');await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>({n:qzBuildQuestions({topics:['salah','taharah'],types:['choice','tf'],diff:'mid',count:20,timer:0,salahSub:['mix']},7).length,wi:wiSearch('кровь','all').length}));
  if(r.n<20)bad('сайт: тест намаз/очищение — '+r.n+' вопросов');if(!r.wi)bad('сайт: «Что если…» не находит «кровь»');if(errs.length)bad('сайт: ошибки '+errs.slice(0,3).join(' | '));}
 console.log('приложение «Фикх» и общий код: '+(fails?'замечаний '+fails:'ок'));if(fails)process.exitCode=1;await b.close();})();

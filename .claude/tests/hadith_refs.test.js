// 7.158: ссылки на хадисы. 1) у каждой ссылки «Бухари 123» в данных есть текст (полный или карточка с тем же номером);
// 2) у карточек номер в подписи совпадает с самой карточкой, нет двух записей с пустым текстом; 3) ссылки нажимаются во всех разделах,
// в том числе внутри нажимаемой карточки; 4) «Бухари 1950; Муслим 1146» — второй источник открывается из окна; 5) слабые помечены.
// Запуск из корня: node .claude/tests/hadith_refs.test.js
const path=require('path'),fs=require('fs');const APP=process.env.APP_DIR||path.resolve(__dirname,'..','..');const {chromium}=require('playwright');
const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const NO_TEXT=['ahmad:12383','ahmad:25341']; // Муснад Ахмада: текста в приложении нет, окно даёт адрес на sunnah.com
(async()=>{const b=await chromium.launch();let fails=0;const bad=m=>{fails++;console.log('  FAIL '+m);};
 const mk=async()=>{const p=await (await b.newContext({viewport:{width:1200,height:844},serviceWorkers:'block'})).newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/^https?:\/\//,r=>{const u=new URL(r.request().url());const f=path.join(APP,decodeURIComponent(u.pathname));if(u.hostname!=='app.local'||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.abort();r.fulfill({body:fs.readFileSync(f),contentType:MT[path.extname(f)]||'application/octet-stream'});});
  await p.goto('http://app.local/index.html');await p.waitForTimeout(3000);return p;};
 const p=await mk();await p.evaluate(()=>loadHadithFull());
 const src={};fs.readdirSync(APP).filter(f=>f==='logic-app.js'||/^data-.*\.js$/.test(f)&&!/changelog|hadith-full/.test(f)).forEach(f=>src[f]=fs.readFileSync(path.join(APP,f),'utf8').split('\n').filter(l=>!/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n'));
 const r=await p.evaluate(src=>{const no={},cards=[];const RE=/((?:аль-|ат-|әл-|әт-|ан-|ән-)?(?:Бухари|Бұхари|Муслим|Мүслім|Мұслім|Тирмизи|Абу Дауд|Абу Давуд|Әбу Дәуіт|Әбу Дәуід|Ибн Маджа|Ибн Мажа|Ибн Мәжа|Ибн Мәжә|Насаи|Нәсәи|Ахмад))\s*,?\s*(?:№\s*)?(\d{1,5})(?![\/\d])/g;let n=0;
  for(const f in src){let m;while(m=RE.exec(src[f])){n++;const bk=m[1].replace(/^(?:аль-|ат-|әл-|әт-|ан-|ән-)/,'');if(hadithFullFind(bk,m[2]))continue;const h=findCitedHadith(bk,m[2]);if(!h||!h.ar||h.ar==='…')no[_hadithBookKey(bk)+':'+m[2]]=f;}}
  const keys={};CITED_HADITHS.forEach(h=>{if(keys[h.key])cards.push('повтор ключа '+h.key);keys[h.key]=1;if(!h.ru||!h.kk||!h.ar)cards.push(h.key+': пустой текст');if(h.num&&h.srcLabel&&!new RegExp('(^|\\D)'+h.num+'(\\D|$)').test(h.srcLabel))cards.push(h.key+': подпись «'+h.srcLabel+'», а номер '+h.num);});
  Object.keys(HADITH_FULL).forEach(k=>{const x=HADITH_FULL[k];if(k!==x.b+':'+x.n||!x.ar||!x.ru||!x.kk)cards.push('полный текст '+k+': неполная запись');});
  return {n,no:Object.keys(no),cards};},src);
 if(r.n<1500)bad('ссылок найдено только '+r.n);r.no.filter(k=>!NO_TEXT.includes(k)).forEach(k=>bad('нет текста: '+k));r.cards.forEach(bad);
 // нажатия: ссылка внутри нажимаемой карточки, второй источник, пометка «слабый»
 const c=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),o={outer:0};const d=document.createElement('div');let cnt=1;d.addEventListener('click',()=>o.outer+=cnt);d.textContent='Проверка (Бухари 1950; Муслим 1146), слабый: Тирмизи 3598';document.body.appendChild(d);await w(120);
  const bs=[...d.querySelectorAll('button.src-chip.hadith')];o.n=bs.length;const body=()=>document.getElementById('hadith-full-body');if(o.n<3)return o;bs[1].click();await w(150);o.t1=document.getElementById('hadith-full-title').textContent;
  bs[2].click();await w(150);o.weak=!!body().querySelector('.hf-weak')||/слабый/.test(body().textContent);cnt=0;d.innerHTML='<button type="button" class="src-chip hadith" data-hadith-book="Бухари" data-hadith-num="1950">аль-Бухари 1950; Муслим 1146</button>';d.firstChild.click();await w(150);
  const a=body().querySelector('.hf-also button');o.also=!!a;if(a){a.click();await w(150);o.t2=document.getElementById('hadith-full-title').textContent;}d.remove();closeHadithFullPopup();
  o.daily=getDailyHadithPool().filter(h=>{const x=findCitedHadith(h.key);return x&&HF_WEAK[x.book+':'+x.num];}).length;return o;});
 if(c.n!==3)bad('в тексте ожили '+c.n+' из 3 ссылок');if(!/1146/.test(c.t1||''))bad('Муслим 1146 открылся как '+c.t1);if(c.outer)bad('нажатие на ссылку сработало и на карточку');if(!c.weak)bad('Тирмизи 3598: нет пометки «слабый»');if(!c.also||!/1146/.test(c.t2||''))bad('второй источник не открывается: '+c.t2);if(c.daily)bad('слабые в «Хадисе дня»: '+c.daily);
 if(p.errs.length)bad('ошибки: '+p.errs.slice(0,3).join(' | '));
 // разделы: ни одной ссылки простым текстом (первый экран раздела с раскрытыми списками)
 const V=['dailyhub','progress','teacher','learn','taharah','howsalah','hadiths','aqidah','hajj','ramadan','adab','calendar','stats','names','sources','prayertimes','sunnahs','stories','dhikr','hisn','sins','charity','fiqhbook'];let qi=0;let links=0;
 const work=async(q)=>{while(qi<V.length){const v=V[qi++];const x=await q.evaluate(async v=>{try{showView(v);}catch(e){return null;}await new Promise(r=>setTimeout(r,450));const el=document.getElementById('view-'+v);if(!el)return null;const t=document.createTreeWalker(el,4);let n,l=[];while(n=t.nextNode()){HF_REF_RE.lastIndex=0;const m=HF_REF_RE.exec(n.nodeValue);if(m&&!n.parentNode.closest('button,a,textarea,.arabic,.src-chip'))l.push(m[0]);}return {l,k:el.querySelectorAll('.src-chip.hadith').length};},v);if(!x)continue;links+=x.k;if(x.l.length)bad('раздел '+v+': не нажимаются '+x.l.slice(0,4).join(', '));}};
 await Promise.all([p,await mk(),await mk()].map(work));if(links<100)bad('во всех разделах только '+links+' ссылок');
 console.log('ссылки на хадисы: '+r.n+' в данных, '+links+' на экранах — '+(fails?'замечаний '+fails:'ок'));if(fails)process.exitCode=1;await b.close();})();

// 7.164: дуа и зикры. 1) у каждого из 267 дуа есть источник, номера правильно записаны, слабые помечены; 2) в арабском нет опечаток набора
// (двойные огласовки, растяжки) и не вернулись исправленные; 3) на экране: кнопки-источники открывают хадис, пометки видны в «Хисне» и «Утро/Вечер»;
// 4) дуа при разговении — из хорошего хадиса; 5) избранное с прежним написанием не теряется. Запуск из корня: node .claude/tests/dua.test.js
const path=require('path'),fs=require('fs');const APP=process.env.APP_DIR||path.resolve(__dirname,'..','..');const {chromium}=require('playwright');
const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
(async()=>{const b=await chromium.launch();let fails=0;const bad=m=>{fails++;console.log('  FAIL '+m);};
 const p=await (await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\//,r=>{const u=new URL(r.request().url());const f=path.join(APP,decodeURIComponent(u.pathname));if(u.hostname!=='app.local'||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.abort();r.fulfill({body:fs.readFileSync(f),contentType:MT[path.extname(f)]||'application/octet-stream'});});
 await p.goto('http://app.local/index.html');await p.waitForTimeout(3000);
 const d=await p.evaluate(async()=>{await loadHisnData();const o=[],B={bukhari:7563,muslim:3033,abudawud:5274,tirmidhi:3956,nasai:5758,ibnmajah:4341,ahmad:27647};
  if(HISN_ITEMS.length!==267)o.push('дуа не 267, а '+HISN_ITEMS.length);let refs=0,seen={};
  HISN_ITEMS.forEach(x=>{const n='№'+x.a+': ';if(seen[x.a])o.push(n+'повтор');seen[x.a]=1;if(!x.r&&!x.s&&!x.w)o.push(n+'нет источника');
   (x.r||[]).forEach(q=>{refs++;const m=/^(\w+):(\d+)(?:=([shdm]))?$/.exec(q);if(!m||!B[m[1]]||+m[2]>B[m[1]]||+m[2]<1)o.push(n+'номер '+q);else if(!m[3]&&!/bukhari|muslim|ahmad/.test(m[1]))o.push(n+'нет оценки '+q);});
   if((x.r||[]).length&&x.r.every(q=>/=[dm]$/.test(q))&&!x.w&&!x.s)o.push(n+'только слабые, а пометки нет');
   ['s','w','rp'].forEach(k=>{if(x[k]&&(x[k].length!==2||!x[k][0]||!x[k][1]))o.push(n+k+' не на двух языках');});if(!x.ru||!x.kk)o.push(n+'нет перевода');
   if(/\u0640/.test(x.ar))o.push(n+'растяжка ـ');if(/([\u064b-\u0650\u0652])[\u064b-\u0650\u0652]/.test(x.ar))o.push(n+'двойная огласовка');});
  const A=HISN_ITEMS.map(x=>x.ar).join(' ');['بِفَضْلِكِ','وَعَلاَنِيَّتَهُ','وَ النَّ','صَعَدْنَا','قَاَلَ'].forEach(w=>{if(A.includes(w))o.push('вернулась опечатка '+w);});
  const D=DHIKR_LIST.map(x=>x.ar+' '+x.tr).join(' ');if(/عَفُوٌّ كَرِيمٌ|…|\.\.\./.test(D))o.push('зикры: «карим» или обрезанная транскрипция');return {o,refs};});d.o.forEach(bad);
 // перенос избранного
 const mv=await p.evaluate(()=>{const o=DHIKR_LIST.find(x=>x.ar.includes('عَفُوٌّ')),old=o.ar.replace('عَفُوٌّ تُحِبُّ','عَفُوٌّ كَرِيمٌ تُحِبُّ'),s=dzS();s.fav=[old];s.goals[old]=7;delete s.r164;const t=dzS();const r=old!==o.ar&&t.fav[0]===o.ar&&t.goals[o.ar]===7&&!t.goals[old];t.fav=[];delete t.goals[o.ar];return r;});if(!mv)bad('избранное и цель не перешли на новое написание');
 let shown=0;
 for(const l of ['ru','kk']){if(await p.evaluate(l=>isKk()!==(l==='kk'),l)){await p.evaluate(()=>document.getElementById('btn-lang-toggle').click());await p.waitForTimeout(1500);}
  const s=await p.evaluate(async(l)=>{const w=t=>new Promise(r=>setTimeout(r,t)),o=[];const kk=isKk();if(kk!==(l==='kk'))o.push('язык не переключился: '+l);showView('hisn');await w(300);let n=0,wk=0,rp=0;
   for(const c of HISN_CATS){window._hisnCat=c.id;renderHisn();const cs=document.querySelectorAll('[data-hisn-card]');cs.forEach(e=>{const it=HISN_ITEMS.find(x=>x.a===e.getAttribute('data-hisn-card'));n+=e.querySelectorAll('.hs-src button.src-chip').length;const t=e.textContent;if(it.w){wk++;if(!t.includes(it.w[kk?1:0].slice(0,25)))o.push('№'+it.a+': пометка не видна');}if(it.rp){rp++;if(!t.includes(it.rp[kk?1:0].slice(0,12)))o.push('№'+it.a+': не сказано, что повторять');}if(e.scrollWidth>e.clientWidth+2)o.push('№'+it.a+': шире экрана');});}
   window._hisnCat=HISN_ITEMS.find(x=>x.a==='136').c;renderHisn();document.querySelector('.hs-src button.src-chip').click();await w(700);const h=document.getElementById('hadith-full-overlay');if(!h||!h.classList.contains('open'))o.push('источник не открывается');closeHadithFullPopup();
   for(const tab of ['m','e']){azOpen(tab);await w(500);const ov=document.getElementById('az-ov');if(!ov.querySelectorAll('.hs-src button').length)o.push('«Утро/Вечер»: нет источников');if(ov.querySelectorAll('.az-weak').length<3)o.push('«Утро/Вечер»: мало пометок');ov.remove();}
   state.ramadanTab='duas';state.ramadanDuaTab='iftar';showView('ramadan');await w(400);const R=document.getElementById('view-ramadan').textContent;const T=['ذَهَبَ الظَّمَأُ','لَكَ صُمْتُ'].map(x=>R.indexOf(x));if(T[0]<0||T[1]<0||T[0]>T[1])o.push('ифтар: порядок дуа '+T);if(!/2357/.test(R)||!/2358|әлсіз|слабым/.test(R))o.push('ифтар: нет источника или пометки');return {o,n};},l);
  s.o.forEach(m=>bad(l+' '+m));shown=s.n;}
 if(errs.length)bad('ошибки: '+errs.slice(0,3).join(' | '));
 console.log('дуа: 267, ссылок '+d.refs+', кнопок на экранах '+shown+' — '+(fails?'замечаний '+fails:'ок'));if(fails)process.exitCode=1;await b.close();})();

// 7.169: казахский режим — у аятов казахский перевод (не арабский и не русский), в том числе без интернета; записи старой «Библиотеки» переходят в «Папки».
// Запуск: node .claude/tests/kk_translation.test.js   (нужен Playwright; ответы сети подменены)
const path=require('path');const {chromium}=require('playwright');const APP=path.resolve(__dirname,'..','..');let bad=0;const ok=(t,c,x)=>{if(!c){bad++;console.log('FAIL',t,x===undefined?'':JSON.stringify(x).slice(0,300))}};
const KK=/[әіңғүұқөһӘІҢҒҮҰҚӨҺ]/;
(async()=>{const b=await chromium.launch();
 for(const net of [true,false]){const p=await (await b.newContext({viewport:{width:390,height:800}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));let direct=0;
  await p.route(/^https?:/,r=>{const u=r.request().url();if(!net)return r.abort();const J=o=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(o)});
   if(/translations\/222/.test(u))return J({translations:Array.from({length:286},(_,i)=>({text:'Қазақша аят '+(i+1)}))});
   if(/alquran\.cloud\/v1\/(surah|ayah)/.test(u)){if(/\/kk\./.test(u))direct++;const mk=i=>({number:i,numberInSurah:i,text:'بِسْمِ '+i});return J({data:/\/ayah\//.test(u)?mk(1):{number:1,name:'x',englishName:'x',numberOfAyahs:7,ayahs:Array.from({length:286},(_,i)=>mk(i+1))}})}
   return r.abort()});
  await p.goto('file://'+APP+'/index.html');await p.waitForTimeout(1500);
  await p.evaluate(()=>{state.settings.lang='kk';state.settings.translation='kk.altai';state.library=[{id:'n_1',type:'note',content:'Моя старая запись',folder:'f1',ts:'x'}];state.libraryFolders=[{id:'default',name:'Общие'},{id:'f1',name:'Полка'}];saveState();localStorage.setItem('quran_hs_surah_kk112',JSON.stringify([{ar:'x',tr:'قل'}]))});
  await p.reload();await p.waitForTimeout(5500);const R=await p.evaluate(async net=>{const o={};const txt=a=>a.map(x=>x.translation||x.tr||'').join(' ');
   o.sur1=txt((await fetchSurah(1)).ayahs);o.sur112=txt((await hsLoadSurah(112,true)));o.old=localStorage.getItem('quran_hs_surah_kk112');
   if(net){o.dua=(await fetchQuranDuaAyah(2,201)).ru;o.card=await fsFetchTr(2,255,'kk.altai');o.sur2=txt((await fetchSurah(2)).ayahs)}
   const it=[...FS.items.values()].filter(x=>!x.del);const note=it.find(x=>x.d&&x.d.text==='Моя старая запись');o.note=!!note;o.folder=note&&FS.items.get(note.p)&&FS.items.get(note.p).n;o.kept=state.library.length;
   for(const v of ['academy','lessons','library']){showView(v);const a=document.querySelector('.view.active');o['v_'+v]=a&&a.id}return o},net);
  const T=net?'с сетью: ':'без сети: ';for(const k of ['sur1','sur112'].concat(net?['dua','card','sur2']:[]))ok(T+k,KK.test(R[k])&&!/[\u0621-\u064a]/.test(R[k]),R[k]);
  ok(T+'старый кэш убран',R.old===null);ok(T+'запись перенесена',R.note&&R.folder==='Полка'&&R.kept===1,R);ok(T+'старые ссылки',R.v_academy==='view-teacher'&&R.v_lessons==='view-teacher'&&R.v_library==='view-bookmarks',R);ok(T+'kk.* с alquran.cloud не запрашивается',direct===0,direct);ok(T+'ошибок нет',!er.length,er);
  await p.reload();await p.waitForTimeout(5000);ok(T+'второй раз не дублируется',await p.evaluate(()=>[...FS.items.values()].filter(x=>!x.del&&x.d&&x.d.text==='Моя старая запись').length)===1);
  await p.evaluate(()=>{window._clMajor='7';showView('changelog')});await p.waitForTimeout(400);
  ok(T+'журнал открывается и догружается',await p.evaluate(async()=>{const n0=CHANGELOG_LOG.length;for(let i=0;i<9&&!document.getElementById('cl-load-rest');i++){const l=document.getElementById('cl-page-last');if(l)l.click()}const b=document.getElementById('cl-load-rest');if(!b)return false;b.click();await new Promise(r=>setTimeout(r,1500));return CHANGELOG_LOG.length>n0&&n0<=80}));
 }
 console.log('казахский перевод аятов, старая «Библиотека», журнал: '+(bad?'ошибок '+bad:'ок'));process.exit(bad?1:0)})();

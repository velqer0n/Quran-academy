// 7.168: робот нажимает все кнопки каждого раздела: ошибки, немые кнопки звука, русский текст в казахском режиме, undefined/NaN.
// Запуск (около 3 минут): node .claude/tests/buttons.test.js [ru|kk]   (нужен Playwright)
if(process.argv.length<5){const {execFile}=require('child_process');const fs=require('fs'),os=require('os');const V='adab aqidah ask ayahday bookmarks cache calendar changelog dailyhub dhikr dict export family fatihaphon fiqhbook games hadiths hajj help hisn home howsalah learn legaldocs memorize more names plans prayertimes progress quiz quizmistakes qurandua ramadan sadaqa search settings shadith sins sources stats stories study sunnahs taharah teacher topics whatif'.split(' ');
 const jobs=[];for(const l of process.argv[2]?[process.argv[2]]:['kk','ru'])for(const v of V)jobs.push([l,l==='kk'?'phone':'pc',l==='kk'?'light':'dark',v]);let n=0,bad=0;const d=fs.mkdtempSync(os.tmpdir()+'/btn-');
 const OKDEAD=/data-dz-minus|data-dz-reset|data-dz-add|data-up|data-down|data-left|data-right|data-gup|data-gdown|data-qb-|qb-recenter|exp-chip|data-car-step|home-|dict-/;
 const next=()=>new Promise(res=>{const j=jobs.shift();if(!j)return res();const o=d+'/'+j.join('_')+'.json';execFile('node',[__filename,...j,o],{timeout:120000,cwd:require('path').resolve(__dirname,'..','..')},()=>{try{const r=JSON.parse(fs.readFileSync(o));n+=r.n;const out=[...r.err.map(x=>['ошибка',...x]),...r.mute.map(x=>['молчит',...x]),...r.dead.filter(x=>!OKDEAD.test(x[1])).map(x=>['мёртвая',...x]),...r.text.map(x=>['текст',...x])];out.forEach(x=>{bad++;console.log('FAIL',j[0],x.join(' | ').slice(0,220))})}catch(e){bad++;console.log('FAIL',j.join(' '),'не дошёл до конца')}next().then(res)})});
 Promise.all([1,2,3,4,5,6].map(next)).then(()=>{console.log('кнопки: нажатий '+n+', замечаний '+bad);process.exit(bad?1:0)});return}
const path=require('path'),fs=require('fs');const APP=process.cwd();const {chromium}=require('playwright');
const [,,LANG,DEV,THEME,VS,OUT]=process.argv;
const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.mp3':'audio/mpeg','.png':'image/png','.svg':'image/svg+xml'};
const inject=()=>{const E=window.__E=[];window.__fx=0;const fx=n=>{window.__fx++;(window.__fxn=window.__fxn||{})[n]=1};
 window.addEventListener('error',e=>{if(e.message)E.push('ERR '+e.message+' @'+(e.lineno||''))});window.addEventListener('unhandledrejection',e=>{const m=String(e.reason&&e.reason.message||e.reason);if(!/fetch|network|play\(\)|NotAllowed|AbortError|no supported source|Failed to load|interrupted/i.test(m))E.push('REJ '+m)});
 const wrap=(o,k,r)=>{const f=o[k];o[k]=function(){fx(k);return r===undefined?f.apply(this,arguments):typeof r==='function'?r():r}};
 wrap(HTMLMediaElement.prototype,'play',()=>Promise.resolve());wrap(HTMLMediaElement.prototype,'pause');wrap(window,'open',()=>null);wrap(Element.prototype,'scrollIntoView');wrap(window,'scrollTo');wrap(HTMLInputElement.prototype,'click');wrap(URL,'createObjectURL');
 wrap(window,'confirm',()=>false);wrap(window,'alert',()=>undefined);wrap(window,'prompt',()=>null);wrap(window,'print',()=>undefined);
 try{Object.defineProperty(navigator,'share',{value:()=>{fx('share');return Promise.resolve()},configurable:true});navigator.clipboard.writeText=()=>{fx('clip');return Promise.resolve()}}catch(e){}
 const si=Storage.prototype.setItem;Storage.prototype.setItem=function(k){fx('store');return si.apply(this,arguments)};HTMLElement.prototype.requestFullscreen=()=>{fx('fs');return Promise.resolve()};
 const oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){fx('aclick');if(!/^https?:|download/.test(this.href)&&!this.download)oc.call(this)};
 document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(a&&/^(https?|mailto|tel|tg|whatsapp):/.test(a.href)&&a.getAttribute('href')[0]!=='#'){fx('link');window.__links=window.__links||new Set();window.__links.add(a.href);e.preventDefault()}},true)};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:DEV==='phone'?{width:360,height:740}:{width:1366,height:800},hasTouch:DEV==='phone',serviceWorkers:'block'});
 await ctx.addInitScript(inject);const p=await ctx.newPage();
 await p.route(/^https?:\/\//,r=>{const u=new URL(r.request().url());const f=path.join(APP,decodeURIComponent(u.pathname));if(u.hostname!=='app.local'||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.abort();r.fulfill({body:fs.readFileSync(f),contentType:MT[path.extname(f)]||'application/octet-stream'});});
 const res={dead:[],err:[],text:[],mute:[],n:0,views:{}};
 const boot=async()=>{await p.goto('http://app.local/index.html');await p.waitForTimeout(2200);await p.evaluate(async({l,t})=>{const W=ms=>new Promise(r=>setTimeout(r,ms));document.querySelectorAll('.onb-skip,[data-onb-skip]').forEach(x=>x.click());if(isKk()!==(l==='kk')){document.getElementById('btn-lang-toggle').click();await W(1200)}state.settings.theme=t;try{applyTheme()}catch(e){}},{l:LANG,t:THEME});};
 await boot();
 const step=async v=>p.evaluate(async({v,LANG,CAP})=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const out={dead:[],err:[],text:[],n:0,mute:[]};
  let cur='';if(!window.__sp){window.__sp=window.speakArText;window.speakArText=function(t){const r=window.__sp.apply(this,arguments);if(!r&&window.__cur)window.__mute.push(window.__cur);return r}}window.__mute=[];
  const vis=e=>{if(!e.isConnected||e.disabled)return false;const r=e.getClientRects();return r.length&&getComputedStyle(e).visibility!=='hidden'};
  const SEL='button,summary,a[href],[role=button],[onclick],input[type=checkbox],select,[style*="cursor:pointer"],[data-sh-open]';
  const lab=e=>((e.innerText||e.getAttribute('aria-label')||e.title||e.id||'').replace(/\s+/g,' ').trim().slice(0,45)||e.outerHTML.slice(0,90))+' <'+(e.id||[...e.attributes].filter(a=>/^data-/.test(a.name)).map(a=>a.name).join()||String(e.className).slice(0,30))+'>';
  const SKIP=/Ещё раз нет! Вы скоро|Латиница — научная транскрипция|Android: Chrome/;const RU=/(?<![а-яёәіңғүұқөһ-])(?:что|или|как|для|от|его|нет|это|ещё|уже|вы|ваш|есть|при|без|после|можно|нажмите|выберите|все|если|только|и)(?![а-яёәіңғүұқөһ-])/gi;
  const scan=from=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.nodeValue.replace(/\s+/g,' ').trim();if(t.length<3||SKIP.test(t)||!n.parentElement||!n.parentElement.offsetParent||n.parentElement.closest('.ayah,[data-onb-lang]')||/SCRIPT|STYLE|OPTION/.test(n.parentElement.tagName))continue;
     if(/undefined|\bNaN\b|\[object/.test(t))out.text.push(['BAD',from,t.slice(0,120)]);else if(LANG==='kk'){const m=t.match(RU)||[];if(m.length&&!/[әғқңөұүһі]/i.test(t))out.text.push(['RU',from,t.slice(0,120)])}else if((t.match(/[әғқңөұүһі]/gi)||[]).length>=3)out.text.push(['KK',from,t.slice(0,120)])}};
  showView(v);await W(500);const cnt={};const done=new Set();let idle=0;const t0=performance.now();
  while(out.n<CAP&&performance.now()-t0<45000){
   const act=document.querySelector('.view.active');if(!act||act.id!=='view-'+v){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));showView(v);await W(80)}
   // открытые окна поверх — сначала их кнопки
   const ov=[...document.querySelectorAll('body>*')].filter(x=>vis(x)&&/fixed/.test(getComputedStyle(x).position)&&x.getBoundingClientRect().height>300&&!x.matches('nav,header'));const scope=ov.length?ov[ov.length-1]:document.getElementById('view-'+v);
   const L=[...scope.querySelectorAll(SEL)].filter(vis).filter(e=>!/lang|btn-view-back|reload|refresh/i.test(e.id)&&!/Обновить|жаңарту|Сброс|тазарту/i.test(e.innerText||'')&&!e.closest('[data-lang],.lang,[data-onb-lang]')&&!/^(Русский|Қазақша)$/.test((e.innerText||'').trim()));
   let e=null,b=1e9;for(const x of L){const k=lab(x);const g=k.replace(/.*</,'');const c=(done.has(k)?1000:0)+(cnt[g]||0);if(c<b){b=c;e=x}}
   if(!e||b>=1000){if(ov.length){const c=scope.querySelector('[class*=close],[data-close],[id*=close]');c?c.click():scope.remove();await W(60);if(++idle>25)break;continue}break}
   const k=lab(e),g=k.replace(/.*</,'');done.add(k);cnt[g]=(cnt[g]||0)+1;if(cnt[g]>8)continue;
   const e0=window.__E.length;let mut=0;const f0=window.__fx,mo=new MutationObserver(m=>mut+=m.length);mo.observe(document.documentElement,{childList:true,subtree:true,attributes:true});window.__cur=k;
   try{if(e.tagName==='SELECT'){e.selectedIndex=(e.selectedIndex+1)%Math.max(1,e.options.length);e.dispatchEvent(new Event('change',{bubbles:true}))}else e.click()}catch(x){out.err.push([k,'throw '+x.message])}
   await W(60);if(!mut&&window.__fx===f0&&!/SELECT|INPUT/.test(e.tagName)){await W(400);if(!mut&&window.__fx===f0)out.dead.push([k,'ov'+ov.length])}mo.disconnect();window.__cur='';out.n++;
   for(const m of window.__E.slice(e0))out.err.push([k,m]);if(out.n%3===0)scan(k);}
  scan('конец');const u=a=>{const s=new Set();return a.filter(x=>{const j=JSON.stringify(x.slice(-1))+(x.length<3?x[0]:'');if(s.has(j))return false;s.add(j);return true})};
  out.dead=u(out.dead);out.err=u(out.err);out.text=u(out.text);out.mute=[...new Set(window.__mute)].map(x=>[x]);return out},{v,LANG,CAP:+(process.env.CAP||160)});
 for(const v of VS.split(',')){let o;try{o=await Promise.race([step(v),new Promise((_,j)=>setTimeout(()=>j(new Error('завис')),150000))])}catch(e){res.err.push([v,'CRASH '+e.message.slice(0,200)]);await boot().catch(()=>{});continue}
  res.views[v]={n:o.n,};res.n+=o.n;for(const k of ['dead','err','text','mute'])o[k].forEach(x=>res[k].push([v,...x]));fs.writeFileSync(OUT,JSON.stringify(res,null,0));
  await boot().catch(()=>{});}
 res.links=await p.evaluate(()=>[...(window.__links||[])]);fs.writeFileSync(OUT,JSON.stringify(res));console.log(OUT.split('/').pop(),'кнопок',res.n,'мёртвых',res.dead.length,'ошибок',res.err.length,'текст',res.text.length,'немых',res.mute.length);process.exit(0)})();

// 7.139: смена языка, когда внутри раздела что-то открыто (карточка буквы в «Анықтамалық/Теории», раздел настроек).
// После переключения открытое должно остаться открытым и быть на новом языке — как при открытии сразу на этом языке.
// Запуск из корня сайта: node .claude/tests/lang_switch_open.test.js  (нужен Playwright с Chromium)
const path=require('path');const APP=process.env.APP_DIR||path.resolve(__dirname,'..','..');const {chromium}=require('playwright');
const CASES=[['learn','.letter-card',6],['settings','.sh-row',1],['settings','.sh-row',2],['settings','.sh-row',4],['settings','.sh-row',5],['settings','.sh-row',6]];
async function run(b,startKk,toggle,[view,sel,idx]){const ctx=await b.newContext({viewport:{width:1400,height:900}});const p=await ctx.newPage();
 await p.route(/^https?:\/\//,r=>r.abort());await p.goto('file://'+path.join(APP,'index.html'));await p.waitForTimeout(2000);
 if(startKk){await p.evaluate(()=>{state.settings.lang='kk';saveState();});await p.reload();await p.waitForTimeout(2200);}
 await p.evaluate(([v,s,i])=>{showView(v);const c=[...document.getElementById('view-'+v).querySelectorAll(s)].filter(x=>x.offsetParent)[i];if(c)c.click();},[view,sel,idx]);await p.waitForTimeout(500);
 if(toggle){await p.evaluate(()=>document.getElementById('btn-lang-toggle').click());await p.waitForTimeout(1800);}
 const t=await p.evaluate(()=>{const s=new Set();const el=document.querySelector('.view.active');const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(!n.parentElement||!n.parentElement.offsetParent)continue;const t=n.nodeValue.replace(/\s+/g,' ').trim();if(t.length>=4&&/[А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(t))s.add(t);}return[...s];});
 await ctx.close();return t;}
(async()=>{const b=await chromium.launch();let fails=0;
 for(const c of CASES){const fKk=await run(b,true,false,c),rk=await run(b,false,true,c),fRu=await run(b,false,false,c),kr=await run(b,true,true,c);
  const e1=rk.filter(x=>!fKk.includes(x)),e2=kr.filter(x=>!fRu.includes(x));
  if(e1.length||e2.length){fails+=e1.length+e2.length;console.log('  '+c.join(' ')+': ru→kk '+JSON.stringify(e1.slice(0,3))+' kk→ru '+JSON.stringify(e2.slice(0,3)));}}
 console.log('смена языка при открытой карточке: остатков другого языка — '+(fails?fails:'0, ок'));if(fails)process.exitCode=1;await b.close();})();

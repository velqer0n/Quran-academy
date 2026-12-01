// 7.111: смена языка — в каждом разделе после переключения те же тексты, что при открытии сразу на этом языке.
// Запуск из корня сайта: node .claude/tests/lang_switch.test.js  (нужен Playwright с Chromium)
const path=require('path');const APP=process.env.APP_DIR||path.resolve(__dirname,'..','..');
const {chromium}=require('playwright');
const VIEWS=['dailyhub','home','study','learn','teacher','games','bookmarks','more','settings','prayertimes','howsalah','cache','changelog'];
async function grab(p){return await p.evaluate(V=>{const out={};const vis=el=>el&&el.offsetParent!==null;
 const txt=root=>{const s=new Set();const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.nodeValue.replace(/\s+/g,' ').trim();if(t.length>=3&&/[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(t)&&vis(n.parentElement))s.add(t.slice(0,60));}return s;};
 out.header=[...txt(document.querySelector('header'))];
 V.forEach(v=>{try{showView(v)}catch(e){};const el=document.getElementById('view-'+v);out[v]=el?[...txt(el)]:[];});return out;},VIEWS);}
async function page(b,startKk,toggleTimes){const ctx=await b.newContext({viewport:{width:1400,height:900}});const p=await ctx.newPage();
 await p.route(/^https?:\/\//,r=>r.abort());await p.goto('file://'+path.join(APP,'index.html'));await p.waitForTimeout(2200);
 if(startKk){await p.evaluate(()=>document.getElementById('btn-lang-toggle').click());await p.waitForTimeout(1500);await p.reload();await p.waitForTimeout(2500);}
 for(let i=0;i<toggleTimes;i++){await p.evaluate(()=>document.getElementById('btn-lang-toggle').click());await p.waitForTimeout(1800);}
 const lang=await p.evaluate(()=>state.settings.lang);const g=await grab(p);await ctx.close();return {lang,g};}
(async()=>{const b=await chromium.launch();
 const freshRu=await page(b,false,0), freshKk=await page(b,true,0), ruToKk=await page(b,false,1), kkToRu=await page(b,true,1);
 let fails=0;const diff=(a,bb,lab)=>{let tot=0;const lines=[];Object.keys(a.g).forEach(k=>{const A=new Set(a.g[k]),B=new Set(bb.g[k]);const extra=[...A].filter(x=>!B.has(x));if(extra.length){tot+=extra.length;lines.push('FAIL '+lab+' — '+k+': '+extra.slice(0,6).join(' ‖ '));}});fails+=tot;lines.forEach(l=>console.log(l));};
 diff(freshKk,ruToKk,'старт на kk: тексты, которых нет после переключения на kk');
 diff(freshRu,kkToRu,'старт на ru: тексты, которых нет после переключения на ru');
 diff(ruToKk,freshKk,'после переключения на kk: тексты, которых нет при открытии на kk');
 diff(kkToRu,freshRu,'после переключения на ru: тексты, которых нет при открытии на ru');
 console.log('смена языка: остатков другого языка — '+(fails?fails:'0, ок'));if(fails)process.exitCode=1;
 await b.close();})();

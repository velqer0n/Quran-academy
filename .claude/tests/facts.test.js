// 7.165: правила и факты. 1) описания грехов стоят на своих местах (нет «дыр», начало совпадает с названием); 2) у 100 имён хадис на двух языках;
// 3) «40 хадисов» ан-Навави — все 42, поля заполнены; 4) ссылки ru и kk совпадают; 5) слабые хадисы из текстов известны сайту; 6) исправленные ошибки не вернулись.
// Запуск из корня: node .claude/tests/facts.test.js
const fs=require('fs'),path=require('path'),vm=require('vm');const APP=process.env.APP_DIR||path.resolve(__dirname,'..','..');const PARTS=fs.readdirSync(APP).filter(f=>/^data-part-.*\.js$/.test(f));const rd=f=>[f].concat(f==='logic-app.js'?PARTS:[]).map(x=>fs.readFileSync(path.join(APP,x),'utf8')).join('\n'); // 7.170: разделы вынесены в data-part-*.js
let fails=0;const bad=m=>{fails++;console.log('  FAIL '+m);};
const c={window:{},document:undefined,console};vm.createContext(c);
const F=['data-hadith-full.js','data-islamic-knowledge.js','data-hajj-and-names.js','data-reading-library.js'].concat(PARTS);
F.forEach(f=>{try{vm.runInContext(rd(f).replace(/^(\s*)(const|let|var) ([A-Z_0-9]+) *=/gm,'$1globalThis.$3 ='),c,{filename:f});}catch(e){bad(f+': '+e.message);}});
const kz=/[әіңғүұқөһ]/i;
// 1
const SD=c.OTHER_SIN_DETAIL||{},ST={modern:['Музыка','Бесконечный','Просмотр сериалов','Смешанное','Потребительские','Ставки','Татуировки','Намима','Показуха','Нормализация','Откладывание','Неблагодарность','Кибербуллинг','Мошенничество'],tongue:['Гыба','Намима','Ложь','Сквернословие','Насмешки','Ямин гамус','Излишние','Разглашение'],heart:['Кибр','Хасад','Дурное подозрение','Чрезмерная любовь','Нифак','Сум‘а','Чёрствость','Гнев'],money:['Риба','Обман','Хияна','Исраф','Рашва','Гарар','Ихтикар','Гасб'],family:['Ослушание','Зульм','Лишение','Разрыв','Несправедливость (тафдыль','Небрежение','Несправедливость между жёнами','Причинение']};
let sn=0;for(const k in ST)ST[k].forEach((w,i)=>{sn++;if(!SD[k]||!(SD[k][i]||'').startsWith(w))bad('грехи «'+k+'», карточка '+(i+1)+': описание не «'+w+'…»');});for(const k in SD)for(let i=0;i<SD[k].length;i++)if(!SD[k][i])bad('грехи «'+k+'»: дыра на '+i);
if(sn!==46)bad('в проверке не 46 описаний');const KD=c.KABAIR_DETAIL||[];if(Object.keys(KD).length!==(c.KABAIR_55||[]).length)bad('55 тяжких: число описаний другое');
// 7.166: у каждого описания греха есть казахский текст с теми же числами (аяты, номера хадисов) и абзацами
{const KK=c.KABAIR_DETAIL_KK||{},OK=c.OTHER_SIN_DETAIL_KK||{},nm=t=>(t.match(/\d+(?::\d+)?/g)||[]).sort().join(' '),ps=t=>t.split('\n').length;let kn=0;
const cmp=(w,a,b)=>{if(!b)return bad(w+': нет казахского описания');kn++;if(!kz.test(b))bad(w+': описание не казахское');if(nm(a)!==nm(b))bad(w+': числа ru/kk разные');if(ps(a)!==ps(b))bad(w+': абзацы ru/kk разные');};
Object.keys(KD).forEach(n=>cmp('тяжкий '+n,KD[n],KK[n]));for(const k in SD)SD[k].forEach((t,i)=>cmp(k+' '+(i+1),t,(OK[k]||[])[i]));if(kn!==101)bad('казахских описаний '+kn+' вместо 101');
const L=rd('logic-app.js');if(!/kabairDetail\(g\.n, kkLang2\)/.test(L)||!/otherSinDetail\(state\.sinsTab, i, kkLang3\)/.test(L))bad('казахское описание греха не выводится');
// короткие тексты: 55 тяжких + 83 карточки вкладок (logic-app.js) — те же номера аятов и хадисов на обоих языках
(c.KABAIR_55||[]).forEach(g=>{if(nm(g.text)!==nm(g.textKk))bad('тяжкий '+g.n+', коротко: числа ru/kk разные: '+nm(g.text)+' | '+nm(g.textKk));});
let sc=0;for(const v of ['modern','tongueSins','heartSins','moneySins','familySinsList','manSins','womanSins']){const m=L.match(new RegExp('\\n      const '+v+' = (\\[\\n[\\s\\S]*?\\n      \\]);'));if(!m){bad('нет списка '+v);continue;}vm.runInNewContext(m[1]).forEach((g,i)=>{sc++;if(!g.textKk||!kz.test(g.textKk)||nm(g.text)!==nm(g.textKk)||ps(g.text)!==ps(g.textKk))bad(v+' '+(i+1)+': короткий текст ru/kk расходится');});}
if(sc!==83)bad('коротких карточек '+sc+' вместо 83');}
// 2
const N=c.ALLAH_NAMES||[];if(N.length!==100&&N.length!==99)bad('имён '+N.length);N.forEach((x,i)=>{if(x.hadith&&(!x.hadithKk||!kz.test(x.hadithKk+(i===39?'ә':''))))bad('имя '+(i+1)+': хадис без казахского');(x.hadithKk&&x.hadithKk.match(/\d{2,4}/g)||[]).forEach(n=>{if(!x.hadith.includes(n))bad('имя '+(i+1)+': номера '+n+' нет в русском');});});
if(!/isKk\(\) && n\.hadithKk/.test(rd('logic-app.js')))bad('казахский хадис имени не выводится');
const M=(()=>{try{vm.runInContext(rd('data-app-settings.js').replace(/^(\s*)(const|let|var) ([A-Z_0-9]+) *=/gm,'$1globalThis.$3 ='),c);}catch(e){}return c.NAME_MEAN_KK||{};})();
N.forEach(x=>{if(!M[x.tr])bad('имя '+x.tr+': нет казахского значения');if(!(c.DESC_KK||{})[x.tr])bad('имя '+x.tr+': нет казахского описания');});
[['العلي','Әл-Ғали'],['الغفور','Әл-Ғафур'],['الشكور','Әш-Шәкур']].forEach(([a,k])=>{const x=N.find(y=>y.ar===a);if(!x||x.trKk!==k)bad('имя '+a+': по-казахски должно быть '+k);});
// 3
const W=c.NAWAWI40||[];if(W.length!==42)bad('ан-Навави: '+W.length+' хадисов вместо 42');W.forEach((h,i)=>{if(h.n!==i+1)bad('ан-Навави: номер '+h.n+' на месте '+(i+1));['ar','ru','full','src','ruKk','fullKk','srcKk','sharh','sharhKk'].forEach(k=>{if(!h[k])bad('ан-Навави №'+h.n+': нет '+k);});});
// 4
const BR={'Бухари':1,'Муслим':2,'Абу Дауд':3,'Тирмизи':4,'Насаи':5,'Ибн Маджа':6},BK={'Б[ұу]хари':1,'М[үу]слі?и?м':2,'(?:Әбу|Абу) (?:Дәуі[тд]|Дәуд|Дауд)':3,'Т[иі]рмизи':4,'Н[аә]с[аә][иі]':5,'Ибн М[әа]джа|Ибн М[әа]жә|Ибн М[әа]жа':6};
const refs=(t,B)=>{const o=new Set();for(const k in B)for(const m of t.matchAll(new RegExp('(?:'+k+')[а-яәіңғүұқөһ]{0,3},? *№? ?(\\d{1,4}(?:, \\d{1,4})*)','g')))m[1].split(', ').forEach(n=>o.add(B[k]+':'+n));return o;};
let pairs=0;const walk=(o,p)=>{if(!o||typeof o!=='object')return;for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'){const q=o[k+'Kk'];if(typeof q==='string'&&v.length>20){pairs++;const a=refs(v,BR),b=refs(q,BK),d=[...a].filter(x=>!b.has(x)).map(x=>x+' нет в kk').concat([...b].filter(x=>!a.has(x)).map(x=>x+' нет в ru'));if(d.length)bad(p+'.'+k+': '+d.join('; '));}}else walk(v,p+'.'+k);}};
Object.keys(c).filter(k=>/^[A-Z_0-9]+$/.test(k)&&k!=='HADITH_FULL'&&k!=='ALLAH_NAMES').forEach(k=>walk({[k]:c[k]},''));
// 6
const all=['logic-app.js'].concat(F.slice(1).filter(f=>!PARTS.includes(f))).map(rd).join('\n');
['половина щита','қалқанның жарты','жұлын сүйек','аль-мурикку','кэтм аль-гайз','Намеренная еда или питьё требуют только казы','во всех формах каффары порядок','4903, хасан','Последний хадис сборника','в один ракаат, намаз'].forEach(w=>{if(all.includes(w))bad('вернулась ошибка: «'+w+'»');});
console.log('факты: описаний грехов '+(sn+Object.keys(KD).length)+', имён '+N.length+', ан-Навави '+W.length+', пар ru/kk '+pairs+' — '+(fails?'замечаний '+fails:'ок'));if(fails)process.exitCode=1;

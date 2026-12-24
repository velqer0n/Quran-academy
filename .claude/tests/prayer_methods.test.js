// 7.168: расчётное время намаза против официальных таблиц (сняты 24.12.2026). Запуск: node .claude/tests/prayer_methods.test.js
const fs=require('fs'),vm=require('vm'),path=require('path');const R=path.resolve(__dirname,'..','..');
const src=fs.readFileSync(R+'/logic-app.js','utf8');const i=src.indexOf('    function calcPrayerTimes(');
const c={state:{settings:{},prayerLoc:{country:'KZ'}},Intl,Date,Math};vm.createContext(c);let TZ=5;c.getPrayerTz=()=>TZ;
vm.runInContext(fs.readFileSync(R+'/data-app-settings.js','utf8')+'\n'+src.slice(i,src.indexOf('\n    }\n',i)+7)+';this.F=calcPrayerTimes',c);
const mn=t=>{const m=/(\d+):(\d+)/.exec(t);return m?+m[1]*60+ +m[2]:NaN};let bad=0,n=0;
const eq=(lab,la,lo,tz,d,m,exp,tol)=>{TZ=tz;const [y,mo,dd]=d.split('-').map(Number);const t=c.F(la,lo,new Date(y,mo-1,dd,12),m);Object.keys(exp).forEach(k=>{n++;const e=Math.abs(mn(t[k])-mn(exp[k]));if(!(e<=tol)){bad++;console.log('FAIL',lab,d,k,'сайт',t[k],'таблица',exp[k])}})};
// муфтият Казахстана, api.muftyat.kz
eq('Астана',51.133333,71.433333,5,'2026-06-20','DUMK',{fajr:'02:07',isha:'22:24'},2);
eq('Астана',51.133333,71.433333,5,'2026-05-20','DUMK',{fajr:'02:14',isha:'22:08'},2);
eq('Астана',51.133333,71.433333,5,'2026-12-20','DUMK',{fajr:'06:32',isha:'17:52'},2);
eq('Петропавловск',54.862222,69.140833,5,'2026-06-20','DUMK',{fajr:'02:05',isha:'22:45'},2);
eq('Петропавловск',54.862222,69.140833,5,'2026-07-25','DUMK',{fajr:'02:25',isha:'22:34'},2);
eq('Атырау',47.116667,51.883333,5,'2026-06-10','DUMK',{fajr:'03:35',isha:'23:30'},2);
// Узбекистан, namoz-vaqti.uz
c.state.prayerLoc.country='UZ';
eq('Ташкент',41.2995,69.2401,5,'2027-01-01','Uzbekistan',{fajr:'06:23',sunrise:'07:49',asr:'15:23',maghrib:'17:08',isha:'18:30'},2);
eq('Ташкент',41.2995,69.2401,5,'2026-06-15','Uzbekistan',{fajr:'03:04',sunrise:'04:49',asr:'17:39',maghrib:'20:02',isha:'21:44'},2);
// Диянет, Стамбул (аср у Диянета шафиитский — не сравниваем)
eq('Стамбул',41.0082,28.9784,3,'2026-12-18','Turkey',{fajr:'06:44',sunrise:'08:17',dhuhr:'13:05',maghrib:'17:44',isha:'19:11'},2);
eq('Стамбул',41.0082,28.9784,3,'2027-01-05','Turkey',{fajr:'06:51',sunrise:'08:22',dhuhr:'13:14',maghrib:'17:56',isha:'19:22'},2);
// Умм аль-Кура: Иша через 90 минут, в Рамадан — через 120
{TZ=3;const g=(y,m,d)=>{const t=c.F(21.4225,39.8262,new Date(y,m-1,d,12),'UmmAlQura');return mn(t.isha)-mn(t.maghrib)};n+=2;if(Math.abs(g(2026,3,1)-120)>2){bad++;console.log('FAIL Рамадан',g(2026,3,1))}if(Math.abs(g(2026,5,1)-90)>2){bad++;console.log('FAIL не Рамадан',g(2026,5,1))}}
// порядок намазов на всех широтах до 65° во все дни года
['MWL','Russia','ISNA','Egypt','Karachi','Turkey','Singapore','DUMK','Uzbekistan'].forEach(m=>{for(const la of [0,25,45,55,60,65])for(let d=0;d<365;d+=7){TZ=0;const t=c.F(la,0,new Date(2026,0,1+d,12),m);if(!t)continue;n++;let p=-1,ok=true;for(const k of ['fajr','sunrise','dhuhr','asr','maghrib','isha']){let v=mn(t[k]);if(k==='isha'&&v<720)v+=1440;if(k==='fajr'&&v>720)v-=1440;if(!(v>p-1441&&(p===-1||v>p)))ok=false;p=v}if(!ok){bad++;if(bad<15)console.log('FAIL порядок',m,la,d,JSON.stringify(t))}}});
console.log('время намаза: сверок '+n+', ошибок '+bad+(bad?'':' — ок'));if(bad)process.exitCode=1;

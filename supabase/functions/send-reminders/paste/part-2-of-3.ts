// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
let n=new Map;for(let r of t.inputs){let o=(r.product||"").trim().toLowerCase(),a=n.get(o);(!a||r.date>a.date)&&n.set(o,
r)}return[...n.values()].filter(r=>r.reminderMode!==q.NONE&&!r.reminderDone).map(r=>this.due(r)).filter(Boolean).sort((r,o)=>(r.
date||"9").localeCompare(o.date||"9"))}regulationOutlook(t,n){{let h=this.forSettings(t.settings);if(h!==this)return h.regulationOutlook(
t,n)}let r=t.settings,o=this.projection(t,n),a=B(t.primo),l=this.range(this.today,w(this.today,n)),i=[];if(a){let h=this.
gddBetween(a.date,w(this.today,-1));i.push(-h),h>=r.reapplyGdd&&i.push(0)}let d=0;return l.map((h,u)=>{d+=h.gdd;let p=i.
length?Math.max(...i.map(s=>Ot(d-s,r.reapplyGdd))):0;return o[u]&&o[u].reapply&&i.push(d),[h,p*100]})}avgDailyGdd(t){let n=this.
range(w(this.today,-t),w(this.today,-1));return n.length?n.reduce((r,o)=>r+o.gdd,0)/n.length:0}avgGp(t){let n=this.range(
w(this.today,-t),w(this.today,-1)).map(ct).filter(r=>r!=null);return n.length?n.reduce((r,o)=>r+o,0)/n.length:0}nBudget(t){
let n=t.settings,r=+this.today.slice(0,4),o=Math.min(12,Math.max(1,n.nSeasonStartMonth)),a=`${r}-${String(o).padStart(2,
"0")}-01`;a>this.today&&(a=`${r-1}-${String(o).padStart(2,"0")}-01`);let l=w(`${+a.slice(0,4)+1}${a.slice(4)}`,-1),i=t.inputs.
filter(y=>y.date>=a&&y.date<=this.today),d=y=>t.allAreas?it(t,y.zoneId??0)/X(t):1,h=i.reduce((y,M)=>{let b=it(t,M.zoneId??
0);return y+(Ft(M,b)||0)*d(M)},0),u=i.filter(y=>Bt(y)&&yt(y.npk)==null).length,p=n.nTargetKgPer100m2>0?n.nTargetKgPer100m2:
Nt,s=y=>y.reduce((M,b)=>M+(ct(b)||0),0),c=s(this.range(a,this.today)),m=s(this.range(w(this.today,1),l)),g=c+m>0?c/(c+m):
0,x=p*g,f=h>p?"Over the yearly target":h<x-.15*p?"Behind pace":h>x+.15*p?"Ahead of pace":"On track";return{seasonStart:a,
applied:h,target:p,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:x,missingNpk:u,fraction:p>0?h/p:0,status:f}}soilTiming(t){
let n=t<0,r=+this.today.slice(5,7),o=(s,c)=>r>=s&&r<=c,a=n?o(7,11):o(1,5),l=n?o(2,5):o(8,11),i=this.range(w(this.today,-60),
w(this.today,14)).filter(s=>s.soil!=null);if(i.length<5)return null;let d=s=>{let c=i.slice(Math.max(0,s-4),s+1);return c.
reduce((m,g)=>m+g.soil,0)/c.length},h=-1;if(i.forEach((s,c)=>{s.date<=this.today&&(h=c)}),h<0)return null;let u=d(h),p=this.
today.slice(0,4);if(a){let s=null;for(let c=4;c<i.length;c++)if(d(c)>=13){s=c;break}return s==null?{title:"Spring pre-em\
ergent",body:`Soil is ${C(u,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:i[s].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${G.pretty(i[s].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${p}`,active:!0}:u<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${G.dmy(i[s].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${p}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${C(u,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return l?u>21?{title:"\
Autumn window approaching",body:`Soil is ${C(u,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:u>=15?{title:"Autumn window open",body:`Soil\
 is ${C(u,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${p}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${C(u,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function Ot(e,t){if(e<0||t<=0)return 0;let n=t/1.3,r=1.8*n,o=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=r?Math.cos(Math.PI/2*(e-n)/(r-n)):e<=o?-.2*Math.sin(Math.PI*(e-r)/(o-r)):0}var Lt=31,Pt=20,It=(e,t=!1)=>Math.exp(t?-.5*((e-Pt)/5.5)**2:-.5*((e-Lt)/7)**2)*100,ct=e=>e.tMax!=null&&e.tMin!=null?It((e.
tMax+e.tMin)/2,!!e.cool):null;function yt(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function Ut(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function Ft(e,t){let n=yt(e.npk);if(n==null)return null;let r=Ut(e.rate,e.rateUnit,t);return r==null?null:r*n/100}function Bt(e){
let t=ft(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var $={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function Kt(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function zt(e,t,n){let r=[],o=$.GREEN,a=(u,p)=>{r.push(p),u.rank>o.rank&&(o=u)},l=e.temp!=null&&e.
rh!=null?Kt(e.temp,e.rh):null,i=n.maxWindKmh;if(e.wind!=null){let u=e.wind;u>i?a($.RED,`Wind ${Math.trunc(u)} km/h: drif\
t risk`):u>i*.75?a($.AMBER,`Breezy (${Math.trunc(u)} km/h)`):u<3&&a($.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>i*1.6?a($.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>i*1.3&&a($.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),l!=null&&(l>10?a($.RED,`Delta T ${l.toFixed(1)}: droplets evaporate fast`):l>8?a($.AMBER,
`Delta T ${l.toFixed(1)}: getting dry, use coarser droplets`):l<2&&(e.wind??99)<6&&a($.AMBER,`Delta T ${l.toFixed(1)} an\
d still air: inversion likely`));let d=e.rain||0,h=e.rainProb||0;return d>=.5||h>=60?a($.RED,`Rain likely (${Math.trunc(
h)}%)`):h>=30&&a($.AMBER,`Chance of rain ${Math.trunc(h)}%`),t.some(u=>(u.rain||0)>=1||(u.rainProb||0)>=50)&&a($.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a($.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a($.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&l==null&&e.
rainProb==null&&(o=$.NONE),{hour:e,time:e.time,deltaT:l,light:o,reasons:r}}function Ht(e,t,n=7,r){let o=e&&e.hourly||[];
if(!o.length)return[];let a=[...o].sort((h,u)=>h.time.localeCompare(u.time)),l=new Map(a.map((h,u)=>[h.time,u])),i=[],d=r.
slice(0,10);for(let h=0;h<n;h++){let u=w(d,h);for(let p of[!0,!1]){let s=p?t.amStartMin:t.pmStartMin,c=p?t.amEndMin:t.pmEndMin;
if(c<=s)continue;let m=[];for(let D=Math.floor(s/60);D<=Math.floor((c-1)/60);D++){let E=`${u}T${String(D).padStart(2,"0")}\
:00`,S=l.get(E);S!=null&&m.push(zt(a[S],a.slice(Math.min(S+1,a.length),Math.min(S+4,a.length)),t))}let g=m.filter(D=>D.light!==
$.NONE),x=g.length?g.reduce((D,E)=>E.light.rank>D.rank?E.light:D,$.GREEN):$.NONE,f=`${w(u,Math.floor(c/1440))}T${String(
Math.floor(c/60)%24).padStart(2,"0")}:${String(c%60).padStart(2,"0")}`,y=[...new Set(g.flatMap(D=>D.reasons))],M=m.map(D=>D.
hour.wind).filter(D=>D!=null),b=m.map(D=>D.hour.gust).filter(D=>D!=null);i.push({date:u,morning:p,startMin:s,endMin:c,light:x,
hours:m,reasons:y,passed:f<r,maxWind:M.length?Math.max(...M):null,maxGust:b.length?Math.max(...b):null,label:`${st(s)}\u2013${st(
c)}`})}}return i}var Wt=e=>e.find(t=>!t.passed&&t.light===$.GREEN)||null,A={LOW:{id:"LOW",label:"Low",rank:0,color:"#2E7\
D32"},MODERATE:{id:"MODERATE",label:"Moderate",rank:1,color:"#F9A825"},HIGH:{id:"HIGH",label:"High",rank:2,color:"#D32F2\
F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}},jt=20,Jt=[{id:"dollar",name:"Dollar spot",grass:"all",about:"\
Small straw-coloured spots the size of a coin that can join into larger patches, with cobweb-like growth on dewy morning\
s.",source:"Smith-Kerns model (Smith et al. 2018, PLoS ONE): the chance of dollar spot from the 5-day average humidity a\
nd air temperature, used when that temperature is 10\u201335\xB0C. High at your alert level (20% is the published action thresho\
ld), moderate from half of it. It was built on bentgrass, so on couch and other warm-season grass treat it as a guide.",
todo:["Consider a preventive fungicide labelled for dollar spot before the risk peaks (check the label).","Keep the lawn\
 fed: dollar spot is worse on nitrogen-hungry turf.","Water early in the morning, not at night, and knock the dew off (m\
ow or drag a hose)."]},{id:"pythium",name:"Pythium blight",grass:"all",about:"Greasy, dark patches that spread fast in h\
ot, humid weather, often along drainage lines or mower tracks.",source:"Nutter, Cole & Schein (1983) weather rule: a hig\
h of 30\xB0C or more, a low of 20\xB0C or more and 14+ hours above 90% humidity is high risk. Moderate is close to it (28\xB0C, 1\
8\xB0C and 10 hours). Most common on ryegrass, bentgrass and greens, less so on couch.",todo:["Water early in the mornin\
g only, and only as much as needed.","Hold off nitrogen during the hot, humid spell.","Mow when the grass is dry so the \
mower doesn't spread it.","On valuable areas, consider a preventive Pythium fungicide (check the label)."]},{id:"largepa\
tch",name:"Large patch",grass:"warm",about:"Rhizoctonia on couch, buffalo, zoysia and kikuyu: orange-edged rings that ca\
n be metres wide, mostly in autumn and spring.",source:"Large patch (Rhizoctonia solani AG2-2 LP) is active when the soi\
l at 6 cm is 10\u201321\xB0C and the turf stays wet. High when the 3-day soil average is in that range and the last two days wer\
e wet (10+ hours above 90% humidity or 5+ mm rain), moderate with one wet day or 6+ humid hours.",todo:["Water only when\
 needed and early in the morning, so the turf doesn't stay wet for long.","Avoid nitrogen in autumn as the soil cools th\
rough 20\xB0C.","Consider a preventive fungicide labelled for large patch in autumn, before the soil drops below 21\xB0C (c\
heck the label).","Improve drainage and reduce thatch in problem spots."]},{id:"brownpatch",name:"Brown patch",grass:"co\
ol",about:"Rhizoctonia on ryegrass, fescue, bluegrass and bentgrass: brown circular patches with a smoky ring on humid s\
ummer mornings.",source:"Brown patch (Rhizoctonia solani) needs warm, humid nights. High when the low is 20\xB0C or more wi\
th 10+ hours above 90% humidity, moderate from a 16\xB0C low with 8+ hours.",todo:["Water early in the morning, not in t\
he evening.","Go easy on nitrogen in hot, humid weather.","Consider a preventive fungicide labelled for brown patch (che\
ck the label)."]}];function Vt(e){let t=new Map;for(let r of e&&e.hourly||[]){if(r.temp==null||r.rh==null)continue;let o=r.
time.slice(0,10),a=t.get(o);a||t.set(o,a={n:0,t:0,rh:0,wet:0,hi:-99,lo:99}),a.n++,a.t+=r.temp,a.rh+=r.rh,r.rh>=90&&a.wet++,
a.hi=Math.max(a.hi,r.temp),a.lo=Math.min(a.lo,r.temp)}let n=new Map;for(let[r,o]of t)o.n>=20&&n.set(r,{meanT:o.t/o.n,meanRh:o.
rh/o.n,wetHrs:Math.round(o.wet*24/o.n),tMax:o.hi,tMin:o.lo});return n}function Zt(e,t){let n=-11.4041+.0894*e+.1932*t;return 1/
(1+Math.exp(-n))}var R=e=>Math.round(e);function Yt(e,t,n,r,o){let a=n.get(t),l=r.get(t)||{},i={level:A.NONE,why:"No hou\
rly weather for this day"};if(e==="dollar"){let p=[0,1,2,3,4].map(f=>n.get(w(t,-f))).filter(Boolean);if(!a||p.length<4)return i;
let s=p.reduce((f,y)=>f+y.meanT,0)/p.length,c=p.reduce((f,y)=>f+y.meanRh,0)/p.length,m=`5-day average ${s.toFixed(1)}\xB0C \
and ${R(c)}% humidity`;if(s<10)return{level:A.LOW,why:`${m}: too cold for dollar spot`};if(s>35)return{level:A.LOW,why:`${m}\
: too hot for dollar spot`};let g=Zt(c,s)*100,x=o.dollarSpotPct>0?o.dollarSpotPct:jt;return{level:g>=x?A.HIGH:g>=x/2?A.MODERATE:
A.LOW,pct:g,why:`${R(g)}% chance (${m})`}}if(!a)return i;let d=l.tMax??a.tMax,h=l.tMin??a.tMin,u=a.wetHrs;if(e==="pythiu\
m"){let p=`High ${R(d)}\xB0C, low ${R(h)}\xB0C, ${u} h above 90% humidity`;return d>=30&&h>=20&&u>=14?{level:A.HIGH,why:p}:
d>=28&&h>=18&&u>=10?{level:A.MODERATE,why:p}:{level:A.LOW,why:p}}if(e==="brownpatch"){let p=`Low ${R(h)}\xB0C, ${u} h ab\
ove 90% humidity`;return h>=20&&u>=10?{level:A.HIGH,why:p}:h>=16&&u>=8?{level:A.MODERATE,why:p}:{level:A.LOW,why:p}}if(e===
"largepatch"){let p=[0,1,2].map(y=>(r.get(w(t,-y))||{}).soil).filter(y=>y!=null);if(!p.length)return i;let s=p.reduce((y,M)=>y+

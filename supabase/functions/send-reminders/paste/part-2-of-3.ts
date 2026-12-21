// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
ergent down before then.`,alertKey:null,active:!1}:s[l].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${C.pretty(s[l].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${f}`,active:!0}:u<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${C.dmy(s[l].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${f}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${_(u,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return i?u>21?{title:"\
Autumn window approaching",body:`Soil is ${_(u,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:u>=15?{title:"Autumn window open",body:`Soil\
 is ${_(u,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${f}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${_(u,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function Rt(e,t){if(e<0||t<=0)return 0;let n=t/1.3,o=1.8*n,r=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=o?Math.cos(Math.PI/2*(e-n)/(o-n)):e<=r?-.2*Math.sin(Math.PI*(e-o)/(r-o)):0}var Qt=31,Xt=20,te=(e,t=!1)=>Math.exp(t?-.5*((e-Xt)/5.5)**2:-.5*((e-Qt)/7)**2)*100,st=e=>e.tMax!=null&&e.tMin!=null?te((e.
tMax+e.tMin)/2,!!e.cool):null;function _t(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function ee(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function ne(e,t){let n=_t(e.npk);if(n==null)return null;let o=ee(e.rate,e.rateUnit,t);return o==null?null:o*n/100}function oe(e){
let t=yt(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var k={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function re(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function ae(e,t,n){let o=[],r=k.GREEN,a=(u,f)=>{o.push(f),u.rank>r.rank&&(r=u)},i=e.temp!=null&&e.
rh!=null?re(e.temp,e.rh):null,s=n.maxWindKmh;if(e.wind!=null){let u=e.wind;u>s?a(k.RED,`Wind ${Math.trunc(u)} km/h: drif\
t risk`):u>s*.75?a(k.AMBER,`Breezy (${Math.trunc(u)} km/h)`):u<3&&a(k.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>s*1.6?a(k.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>s*1.3&&a(k.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),i!=null&&(i>10?a(k.RED,`Delta T ${i.toFixed(1)}: droplets evaporate fast`):i>8?a(k.AMBER,
`Delta T ${i.toFixed(1)}: getting dry, use coarser droplets`):i<2&&(e.wind??99)<6&&a(k.AMBER,`Delta T ${i.toFixed(1)} an\
d still air: inversion likely`));let c=e.rain||0,h=e.rainProb||0;return c>=.5||h>=60?a(k.RED,`Rain likely (${Math.trunc(
h)}%)`):h>=30&&a(k.AMBER,`Chance of rain ${Math.trunc(h)}%`),t.some(u=>(u.rain||0)>=1||(u.rainProb||0)>=50)&&a(k.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(k.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(k.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&i==null&&e.
rainProb==null&&(r=k.NONE),{hour:e,time:e.time,deltaT:i,light:r,reasons:o}}function se(e,t,n=7,o){let r=e&&e.hourly||[];
if(!r.length)return[];let a=[...r].sort((h,u)=>h.time.localeCompare(u.time)),i=new Map(a.map((h,u)=>[h.time,u])),s=[],c=o.
slice(0,10);for(let h=0;h<n;h++){let u=w(c,h);for(let f of[!0,!1]){let l=f?t.amStartMin:t.pmStartMin,d=f?t.amEndMin:t.pmEndMin;
if(d<=l)continue;let p=[];for(let D=Math.floor(l/60);D<=Math.floor((d-1)/60);D++){let E=`${u}T${String(D).padStart(2,"0")}\
:00`,T=i.get(E);T!=null&&p.push(ae(a[T],a.slice(Math.min(T+1,a.length),Math.min(T+4,a.length)),t))}let y=p.filter(D=>D.light!==
k.NONE),b=y.length?y.reduce((D,E)=>E.light.rank>D.rank?E.light:D,k.GREEN):k.NONE,m=`${w(u,Math.floor(d/1440))}T${String(
Math.floor(d/60)%24).padStart(2,"0")}:${String(d%60).padStart(2,"0")}`,g=[...new Set(y.flatMap(D=>D.reasons))],$=p.map(D=>D.
hour.wind).filter(D=>D!=null),x=p.map(D=>D.hour.gust).filter(D=>D!=null);s.push({date:u,morning:f,startMin:l,endMin:d,light:b,
hours:p,reasons:g,passed:m<o,maxWind:$.length?Math.max(...$):null,maxGust:x.length?Math.max(...x):null,label:`${$t(l)}\u2013${$t(
d)}`})}}return s}var ie=e=>e.find(t=>!t.passed&&t.light===k.GREEN)||null,A={LOW:{id:"LOW",label:"Low",rank:0,color:"#2E7\
D32"},MODERATE:{id:"MODERATE",label:"Moderate",rank:1,color:"#F9A825"},HIGH:{id:"HIGH",label:"High",rank:2,color:"#D32F2\
F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}},le=20,ce=[{id:"dollar",name:"Dollar spot",grass:"all",about:"\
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
ck the label)."]}];function ue(e){let t=new Map;for(let o of e&&e.hourly||[]){if(o.temp==null||o.rh==null)continue;let r=o.
time.slice(0,10),a=t.get(r);a||t.set(r,a={n:0,t:0,rh:0,wet:0,hi:-99,lo:99}),a.n++,a.t+=o.temp,a.rh+=o.rh,o.rh>=90&&a.wet++,
a.hi=Math.max(a.hi,o.temp),a.lo=Math.min(a.lo,o.temp)}let n=new Map;for(let[o,r]of t)r.n>=20&&n.set(o,{meanT:r.t/r.n,meanRh:r.
rh/r.n,wetHrs:Math.round(r.wet*24/r.n),tMax:r.hi,tMin:r.lo});return n}function de(e,t){let n=-11.4041+.0894*e+.1932*t;return 1/
(1+Math.exp(-n))}var H=e=>Math.round(e);function he(e,t,n,o,r){let a=n.get(t),i=o.get(t)||{},s={level:A.NONE,why:"No hou\
rly weather for this day"};if(e==="dollar"){let f=[0,1,2,3,4].map(m=>n.get(w(t,-m))).filter(Boolean);if(!a||f.length<4)return s;
let l=f.reduce((m,g)=>m+g.meanT,0)/f.length,d=f.reduce((m,g)=>m+g.meanRh,0)/f.length,p=`5-day average ${l.toFixed(1)}\xB0C \
and ${H(d)}% humidity`;if(l<10)return{level:A.LOW,why:`${p}: too cold for dollar spot`};if(l>35)return{level:A.LOW,why:`${p}\
: too hot for dollar spot`};let y=de(d,l)*100,b=r.dollarSpotPct>0?r.dollarSpotPct:le;return{level:y>=b?A.HIGH:y>=b/2?A.MODERATE:
A.LOW,pct:y,why:`${H(y)}% chance (${p})`}}if(!a)return s;let c=i.tMax??a.tMax,h=i.tMin??a.tMin,u=a.wetHrs;if(e==="pythiu\
m"){let f=`High ${H(c)}\xB0C, low ${H(h)}\xB0C, ${u} h above 90% humidity`;return c>=30&&h>=20&&u>=14?{level:A.HIGH,why:f}:
c>=28&&h>=18&&u>=10?{level:A.MODERATE,why:f}:{level:A.LOW,why:f}}if(e==="brownpatch"){let f=`Low ${H(h)}\xB0C, ${u} h ab\
ove 90% humidity`;return h>=20&&u>=10?{level:A.HIGH,why:f}:h>=16&&u>=8?{level:A.MODERATE,why:f}:{level:A.LOW,why:f}}if(e===
"largepatch"){let f=[0,1,2].map(g=>(o.get(w(t,-g))||{}).soil).filter(g=>g!=null);if(!f.length)return s;let l=f.reduce((g,$)=>g+
$,0)/f.length,d=g=>{let $=n.get(g),x=o.get(g)||{};return $&&$.wetHrs>=10||(x.rain||0)>=5},p=i.rain||0,y=`Soil ${l.toFixed(
1)}\xB0C, ${u} h above 90% humidity${p>=1?`, ${H(p)} mm rain`:""}`;if(l<10||l>21)return{level:A.LOW,why:`${y}: soil ${l<
10?"too cold":"too warm"} for large patch`};let b=d(t),m=d(w(t,-1));return b&&m?{level:A.HIGH,why:y}:b||m||u>=6?{level:A.
MODERATE,why:y}:{level:A.LOW,why:y}}return s}function me(e){let t=e.settings,o=F(e)?I(e).map(s=>gt(t,s)):[t],r=o.some(s=>L(
s)),a=o.some(s=>!L(s)),i=String(t.diseaseOff||"").split(",");return ce.filter(s=>!i.includes(s.id)&&(s.grass==="all"||(s.
grass==="cool"?r:a)))}function pe(e,t,n,o=5,r=3){let a=ue(t),i=new Map((t&&t.recent||[]).map(s=>[s.date,s]));return me(e).
map(s=>{let c=[];for(let h=-r;h<=o;h++){let u=w(n,h);c.push({date:u,...he(s.id,u,a,i,e.settings)})}return{disease:s,days:c}})}
function fe(e,t,n){let o=[];for(let{disease:r,days:a}of pe(e,t,n,3,7)){let i=a.findIndex(u=>u.date>=n&&u.level===A.HIGH);
if(i<0)continue;let s=i;for(;s>0&&a[s-1].level===A.HIGH;)s--;let c=a[i],h=c.date===n?"today":c.date===w(n,1)?"tomorrow":
`from ${C.pretty(c.date)}`;o.push({key:`disease-${r.id}-${a[s].date}`,title:`${r.name} risk high ${h}`,body:`${c.why}. ${r.
todo[0]}`})}return o}var rt={couch:{grass:"Couch",minMm:20,maxMm:30,defaultMm:25,maxRate:4.5},buffalo:{grass:"Buffalo",minMm:35,
maxMm:50,defaultMm:40,maxRate:4},zoysia:{grass:"Zoysia",minMm:25,maxMm:40,defaultMm:30,maxRate:3},kikuyu:{grass:"Kikuyu",
minMm:30,maxMm:40,defaultMm:35,maxRate:6},rye:{grass:"Ryegrass",minMm:40,maxMm:50,defaultMm:45,maxRate:4},kbg:{grass:"Ke\
ntucky blue",minMm:45,maxMm:65,defaultMm:50,maxRate:3.5},fescue:{grass:"Tall fescue",minMm:50,maxMm:75,defaultMm:60,maxRate:4.5},
bent:{grass:"Bentgrass",minMm:10,maxMm:20,defaultMm:15,maxRate:3}};function Tt(e){let t=ft(e.modelPreset).id;if(t.startsWith("couch_"))return rt.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[t];return n?rt[n]:L(e)?rt.rye:
rt.couch}function ge(e,t){let n=F(e),o=n?gt(e.settings,t):e.settings;return n&&t.mowHeightMm>0?t.mowHeightMm:(!n||!t.modelPreset)&&
e.settings.mowHeightMm>0?e.settings.mowHeightMm:Tt(o).defaultMm}function ye(e,t,n){let o=e.forSettings(t.settings),r=t.settings,a=Tt(r),i=t.primo.map(M=>M.date).sort(),s=o.today,c=(M,R)=>{
let N=null;for(let P of i)P<=M&&(N=P);let S=N?o.gddBetween(N,w(M,-1)):null,j=new Set(i),J=[];for(let P=0,O=M;P<R;P++,O=w(
O,1)){j.has(O)&&(S=0);let Z=o.day(O);S!=null&&(S+=Z.gdd);let nt=S==null?1:1-.5*Rt(S,r.reapplyGdd);J.push([Z,a.maxRate*((st(
Z)??0)/100)*nt])}return J},h=c(s,7),u=h.reduce((M,R)=>M+R[1],0)/h.length,f=u<.4?null:n*.5/u,l=o.cool?30:35,d=h.map(M=>st(
M[0])).filter(M=>M!=null),p=h.filter(([M])=>M.src!==v.NORMAL&&(M.tMax??0)>=l).length>=2?"HEAT":h.some(([M])=>M.src!==v.NORMAL&&
(M.tMin??99)<=0)?"FROST":d.length&&d.reduce((M,R)=>M+R,0)/d.length<20?"COLD":"NONE",y=p==="NONE"?null:Math.round(n*1.2),
b=V(t.mows),m={profile:a,targetMm:n,last:b,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,intervalDays:f,stress:p,
raiseToMm:y};if(!b||!o.hasWeather)return m;let g=b.heightMm,$=g*1.5,x=w(b.date,1),D=Math.max(0,Q(x,s)+1)+60,E=0,T=g,G=null,
z=null;for(let[M,R]of c(x,D))if(E+=R,M.date<=s&&(T=g+E),G==null&&g+E>=$&&(G=M.date,z=M.src),G!=null&&M.date>s)break;return{
...m,heightNowMm:T,mowAtMm:$,next:G,nextSrc:z}}var we=(e,t)=>e.next!=null&&e.next<=t;function Nt(e,t,n){let o=e.settings,r=n.slice(0,10),a=new Y(t,o,r),i=[],s=new Set,c=(l,d,p)=>{s.has(l)||(s.add(l),i.push(
{key:l,title:d,body:p}))},h=!1,u=!1,f=F(e);for(let l of I(e)){let d=wt(e,l),p=f?`${l.name}: `:"",y=m=>f&&m===B?"":f?`-z${l.
id}`:"";if(o.primoNotify){let m=a.cycle(d);if(m.last){let g=Math.trunc(m.fraction*100),$=m.predicted?C.pretty(m.predicted):
"soon";m.fraction>=1?c(`primo-due-${m.last.id}${y(m.last.zoneId??0)}`,`${p}Time to reapply PGR`,`${Math.trunc(m.gddSince)}\
 of ${Math.trunc(m.threshold)} GDD since ${C.pretty(m.last.date)}. Reapply now to avoid rebound growth.`):g>=o.warnPercent&&
c(`primo-warn-${m.last.id}${y(m.last.zoneId??0)}`,`${p}PGR reapply coming up`,`${g}% of the interval used (${Math.trunc(
m.gddSince)}/${Math.trunc(m.threshold)} GDD). Predicted reapply: ${$}.`),m.predicted&&m.predicted<=w(r,3)&&(h=!0)}}let b=a.
activeDues(d);if(b.some(m=>m.entry.form===qt.LIQUID&&m.date&&m.date<=w(r,3))&&(u=!0),o.inputNotify)for(let m of b)m.date&&
m.date<=r&&c(`input-${m.entry.id}${y(m.entry.zoneId??0)}`,`${p}${m.entry.product} is due again`,`Last applied ${C.pretty(
m.entry.date)} at ${_(m.entry.rate)} ${m.entry.rateUnit}. ${m.basis}.`);if(o.mowReminderSmart){let m=ye(a,d,ge(e,l));m.last&&
we(m,r)&&c(`mow-smart-${m.last.id}${y(m.last.zoneId??0)}`,`${p}Time to mow`,`The grass is about ${Math.round(m.heightNowMm)}\
 mm. Mow back to ${_(m.raiseToMm??m.targetMm)} mm, taking off no more than a third.`)}else if(o.mowReminderDays>0){let m=V(
d.mows);if(m){let g=Q(m.date,r);g>=o.mowReminderDays&&c(`mow-${m.id}${y(m.zoneId??0)}`,`${p}Time to mow`,`It's been ${g}\
 days since you mowed at ${_(m.heightMm)} mm.`)}}}if(o.inputNotify)for(let l of ke(a,e))c(l.key,l.title,l.body);if(o.weatherAlerts&&

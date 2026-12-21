// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
0,x=m*w,p=h>m?"Over the yearly target":h<x-.15*m?"Behind pace":h>x+.15*m?"Ahead of pace":"On track";return{seasonStart:a,
applied:h,target:m,defaultTarget:!(n.nTargetKgPer100m2>0),expectedByNow:x,missingNpk:d,fraction:m>0?h/m:0,status:p}}soilTiming(t){
let n=t<0,o=+this.today.slice(5,7),r=(l,u)=>o>=l&&o<=u,a=n?r(7,11):r(1,5),i=n?r(2,5):r(8,11),s=this.range(y(this.today,-60),
y(this.today,14)).filter(l=>l.soil!=null);if(s.length<5)return null;let c=l=>{let u=s.slice(Math.max(0,l-4),l+1);return u.
reduce((f,w)=>f+w.soil,0)/u.length},h=-1;if(s.forEach((l,u)=>{l.date<=this.today&&(h=u)}),h<0)return null;let d=c(h),m=this.
today.slice(0,4);if(a){let l=null;for(let u=4;u<s.length;u++)if(c(u)>=13){l=u;break}return l==null?{title:"Spring pre-em\
ergent",body:`Soil is ${N(d,0)}\xB0C (5-day avg). Summer grass starts germinating once soil holds above 13\xB0C, so get pre-em\
ergent down before then.`,alertKey:null,active:!1}:s[l].date>this.today?{title:"Spring pre-emergent: apply soon",body:`S\
oil is forecast to reach a 13\xB0C average around ${G.pretty(s[l].date)}. Apply summer grass pre-emergent in the next fe\
w days.`,alertKey:`preem-spring-${m}`,active:!0}:d<18?{title:"Spring pre-emergent window open",body:`Soil has averaged a\
bove 13\xB0C since ${G.dmy(s[l].date)}. Summer grass is germinating: apply pre-emergent now if you haven't.`,alertKey:`p\
reem-spring-${m}`,active:!0}:{title:"Spring pre-emergent window closing",body:`Soil is ${N(d,0)}\xB0C. Pre-emergent applied\
 now will miss early germination; consider post-emergent control instead.`,alertKey:null,active:!1}}return i?d>21?{title:"\
Autumn window approaching",body:`Soil is ${N(d,0)}\xB0C. When it drops below 21\xB0C it's time for spring dead spot preventati\
ve fungicide and winter grass (Poa) pre-emergent.`,alertKey:null,active:!1}:d>=15?{title:"Autumn window open",body:`Soil\
 is ${N(d,0)}\xB0C (21\u219215\xB0C window). Apply spring dead spot preventative and winter grass pre-emergent now.`,alertKey:`\
autumn-${m}`,active:!0}:{title:"Autumn window closing",body:`Soil is ${N(d,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,
active:!1}:null}};function Dt(e,t){if(e<0||t<=0)return 0;let n=t/1.3,o=1.8*n,r=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.
sqrt(e/n)):e<=o?Math.cos(Math.PI/2*(e-n)/(o-n)):e<=r?-.2*Math.sin(Math.PI*(e-o)/(r-o)):0}var Zt=31,Vt=20,Yt=(e,t=!1)=>Math.exp(t?-.5*((e-Vt)/5.5)**2:-.5*((e-Zt)/7)**2)*100,X=e=>e.tMax!=null&&e.tMin!=null?Yt((e.
tMax+e.tMin)/2,!!e.cool):null;function St(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function qt(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function Qt(e,t){let n=St(e.npk);if(n==null)return null;let o=qt(e.rate,e.rateUnit,t);return o==null?null:o*n/100}function Xt(e){
let t=pt(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var k={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function te(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function ee(e,t,n){let o=[],r=k.GREEN,a=(d,m)=>{o.push(m),d.rank>r.rank&&(r=d)},i=e.temp!=null&&e.
rh!=null?te(e.temp,e.rh):null,s=n.maxWindKmh;if(e.wind!=null){let d=e.wind;d>s?a(k.RED,`Wind ${Math.trunc(d)} km/h: drif\
t risk`):d>s*.75?a(k.AMBER,`Breezy (${Math.trunc(d)} km/h)`):d<3&&a(k.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>s*1.6?a(k.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>s*1.3&&a(k.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),i!=null&&(i>10?a(k.RED,`Delta T ${i.toFixed(1)}: droplets evaporate fast`):i>8?a(k.AMBER,
`Delta T ${i.toFixed(1)}: getting dry, use coarser droplets`):i<2&&(e.wind??99)<6&&a(k.AMBER,`Delta T ${i.toFixed(1)} an\
d still air: inversion likely`));let c=e.rain||0,h=e.rainProb||0;return c>=.5||h>=60?a(k.RED,`Rain likely (${Math.trunc(
h)}%)`):h>=30&&a(k.AMBER,`Chance of rain ${Math.trunc(h)}%`),t.some(d=>(d.rain||0)>=1||(d.rainProb||0)>=50)&&a(k.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?a(k.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&a(k.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&i==null&&e.
rainProb==null&&(r=k.NONE),{hour:e,time:e.time,deltaT:i,light:r,reasons:o}}function ne(e,t,n=7,o){let r=e&&e.hourly||[];
if(!r.length)return[];let a=[...r].sort((h,d)=>h.time.localeCompare(d.time)),i=new Map(a.map((h,d)=>[h.time,d])),s=[],c=o.
slice(0,10);for(let h=0;h<n;h++){let d=y(c,h);for(let m of[!0,!1]){let l=m?t.amStartMin:t.pmStartMin,u=m?t.amEndMin:t.pmEndMin;
if(u<=l)continue;let f=[];for(let D=Math.floor(l/60);D<=Math.floor((u-1)/60);D++){let R=`${d}T${String(D).padStart(2,"0")}\
:00`,S=i.get(R);S!=null&&f.push(ee(a[S],a.slice(Math.min(S+1,a.length),Math.min(S+4,a.length)),t))}let w=f.filter(D=>D.light!==
k.NONE),x=w.length?w.reduce((D,R)=>R.light.rank>D.rank?R.light:D,k.GREEN):k.NONE,p=`${y(d,Math.floor(u/1440))}T${String(
Math.floor(u/60)%24).padStart(2,"0")}:${String(u%60).padStart(2,"0")}`,g=[...new Set(w.flatMap(D=>D.reasons))],$=f.map(D=>D.
hour.wind).filter(D=>D!=null),b=f.map(D=>D.hour.gust).filter(D=>D!=null);s.push({date:d,morning:m,startMin:l,endMin:u,light:x,
hours:f,reasons:g,passed:p<o,maxWind:$.length?Math.max(...$):null,maxGust:b.length?Math.max(...b):null,label:`${yt(l)}\u2013${yt(
u)}`})}}return s}var oe=e=>e.find(t=>!t.passed&&t.light===k.GREEN)||null,A={LOW:{id:"LOW",label:"Low",rank:0,color:"#2E7\
D32"},MODERATE:{id:"MODERATE",label:"Moderate",rank:1,color:"#F9A825"},HIGH:{id:"HIGH",label:"High",rank:2,color:"#D32F2\
F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}},re=20,ae=[{id:"dollar",name:"Dollar spot",grass:"all",about:"\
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
ck the label)."]}];function se(e){let t=new Map;for(let o of e&&e.hourly||[]){if(o.temp==null||o.rh==null)continue;let r=o.
time.slice(0,10),a=t.get(r);a||t.set(r,a={n:0,t:0,rh:0,wet:0,hi:-99,lo:99}),a.n++,a.t+=o.temp,a.rh+=o.rh,o.rh>=90&&a.wet++,
a.hi=Math.max(a.hi,o.temp),a.lo=Math.min(a.lo,o.temp)}let n=new Map;for(let[o,r]of t)r.n>=20&&n.set(o,{meanT:r.t/r.n,meanRh:r.
rh/r.n,wetHrs:Math.round(r.wet*24/r.n),tMax:r.hi,tMin:r.lo});return n}function ie(e,t){let n=-11.4041+.0894*e+.1932*t;return 1/
(1+Math.exp(-n))}var L=e=>Math.round(e);function le(e,t,n,o,r){let a=n.get(t),i=o.get(t)||{},s={level:A.NONE,why:"No hou\
rly weather for this day"};if(e==="dollar"){let m=[0,1,2,3,4].map(p=>n.get(y(t,-p))).filter(Boolean);if(!a||m.length<4)return s;
let l=m.reduce((p,g)=>p+g.meanT,0)/m.length,u=m.reduce((p,g)=>p+g.meanRh,0)/m.length,f=`5-day average ${l.toFixed(1)}\xB0C \
and ${L(u)}% humidity`;if(l<10)return{level:A.LOW,why:`${f}: too cold for dollar spot`};if(l>35)return{level:A.LOW,why:`${f}\
: too hot for dollar spot`};let w=ie(u,l)*100,x=r.dollarSpotPct>0?r.dollarSpotPct:re;return{level:w>=x?A.HIGH:w>=x/2?A.MODERATE:
A.LOW,pct:w,why:`${L(w)}% chance (${f})`}}if(!a)return s;let c=i.tMax??a.tMax,h=i.tMin??a.tMin,d=a.wetHrs;if(e==="pythiu\
m"){let m=`High ${L(c)}\xB0C, low ${L(h)}\xB0C, ${d} h above 90% humidity`;return c>=30&&h>=20&&d>=14?{level:A.HIGH,why:m}:
c>=28&&h>=18&&d>=10?{level:A.MODERATE,why:m}:{level:A.LOW,why:m}}if(e==="brownpatch"){let m=`Low ${L(h)}\xB0C, ${d} h ab\
ove 90% humidity`;return h>=20&&d>=10?{level:A.HIGH,why:m}:h>=16&&d>=8?{level:A.MODERATE,why:m}:{level:A.LOW,why:m}}if(e===
"largepatch"){let m=[0,1,2].map(g=>(o.get(y(t,-g))||{}).soil).filter(g=>g!=null);if(!m.length)return s;let l=m.reduce((g,$)=>g+
$,0)/m.length,u=g=>{let $=n.get(g),b=o.get(g)||{};return $&&$.wetHrs>=10||(b.rain||0)>=5},f=i.rain||0,w=`Soil ${l.toFixed(
1)}\xB0C, ${d} h above 90% humidity${f>=1?`, ${L(f)} mm rain`:""}`;if(l<10||l>21)return{level:A.LOW,why:`${w}: soil ${l<
10?"too cold":"too warm"} for large patch`};let x=u(t),p=u(y(t,-1));return x&&p?{level:A.HIGH,why:w}:x||p||d>=6?{level:A.
MODERATE,why:w}:{level:A.LOW,why:w}}return s}function ce(e){let t=e.settings,o=j(e)?W(e).map(s=>ht(t,s)):[t],r=o.some(s=>B(
s)),a=o.some(s=>!B(s)),i=String(t.diseaseOff||"").split(",");return ae.filter(s=>!i.includes(s.id)&&(s.grass==="all"||(s.
grass==="cool"?r:a)))}function ue(e,t,n,o=5,r=3){let a=se(t),i=new Map((t&&t.recent||[]).map(s=>[s.date,s]));return ce(e).
map(s=>{let c=[];for(let h=-r;h<=o;h++){let d=y(n,h);c.push({date:d,...le(s.id,d,a,i,e.settings)})}return{disease:s,days:c}})}
function de(e,t,n){let o=[];for(let{disease:r,days:a}of ue(e,t,n,3,7)){let i=a.findIndex(d=>d.date>=n&&d.level===A.HIGH);
if(i<0)continue;let s=i;for(;s>0&&a[s-1].level===A.HIGH;)s--;let c=a[i],h=c.date===n?"today":c.date===y(n,1)?"tomorrow":
`from ${G.pretty(c.date)}`;o.push({key:`disease-${r.id}-${a[s].date}`,title:`${r.name} risk high ${h}`,body:`${c.why}. ${r.
todo[0]}`})}return o}var q={couch:{grass:"Couch",minMm:20,maxMm:30,defaultMm:25,maxRate:4.5},buffalo:{grass:"Buffalo",minMm:35,
maxMm:50,defaultMm:40,maxRate:4},zoysia:{grass:"Zoysia",minMm:25,maxMm:40,defaultMm:30,maxRate:3},kikuyu:{grass:"Kikuyu",
minMm:30,maxMm:40,defaultMm:35,maxRate:6},rye:{grass:"Ryegrass",minMm:40,maxMm:50,defaultMm:45,maxRate:4},kbg:{grass:"Ke\
ntucky blue",minMm:45,maxMm:65,defaultMm:50,maxRate:3.5},fescue:{grass:"Tall fescue",minMm:50,maxMm:75,defaultMm:60,maxRate:4.5},
bent:{grass:"Bentgrass",minMm:10,maxMm:20,defaultMm:15,maxRate:3}};function kt(e){let t=dt(e.modelPreset).id;if(t.startsWith("couch_"))return q.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[t];return n?q[n]:B(e)?q.rye:
q.couch}function he(e,t){let n=j(e),o=n?ht(e.settings,t):e.settings;return n&&t.mowHeightMm>0?t.mowHeightMm:(!n||!t.modelPreset)&&
e.settings.mowHeightMm>0?e.settings.mowHeightMm:kt(o).defaultMm}function pe(e,t,n){let o=e.forSettings(t.settings),r=t.settings,a=kt(r),i=t.primo.map(M=>M.date).sort(),s=o.today,c=(M,v)=>{
let O=null;for(let F of i)F<=M&&(O=F);let _=O?o.gddBetween(O,y(M,-1)):null,Ut=new Set(i),mt=[];for(let F=0,V=M;F<v;F++,V=
y(V,1)){Ut.has(V)&&(_=0);let ot=o.day(V);_!=null&&(_+=ot.gdd);let Ft=_==null?1:1-.5*Dt(_,r.reapplyGdd);mt.push([ot,a.maxRate*
((X(ot)??0)/100)*Ft])}return mt},h=c(s,7),d=h.reduce((M,v)=>M+v[1],0)/h.length,m=d<.4?null:n*.5/d,l=o.cool?30:35,u=h.map(
M=>X(M[0])).filter(M=>M!=null),f=h.filter(([M])=>M.src!==C.NORMAL&&(M.tMax??0)>=l).length>=2?"HEAT":h.some(([M])=>M.src!==
C.NORMAL&&(M.tMin??99)<=0)?"FROST":u.length&&u.reduce((M,v)=>M+v,0)/u.length<20?"COLD":"NONE",w=f==="NONE"?null:Math.round(
n*1.2),x=K(t.mows),p={profile:a,targetMm:n,last:x,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,intervalDays:m,stress:f,
raiseToMm:w};if(!x||!o.hasWeather)return p;let g=x.heightMm,$=g*1.5,b=y(x.date,1),D=Math.max(0,z(b,s)+1)+60,R=0,S=g,E=null,
T=null;for(let[M,v]of c(b,D))if(R+=v,M.date<=s&&(S=g+R),E==null&&g+R>=$&&(E=M.date,T=M.src),E!=null&&M.date>s)break;return{
...p,heightNowMm:S,mowAtMm:$,next:E,nextSrc:T}}var me=(e,t)=>e.next!=null&&e.next<=t;function At(e,t,n){let o=e.settings,r=n.slice(0,10),a=new ut(t,o,r),i=[],s=new Set,c=(l,u,f)=>{s.has(l)||(s.add(l),i.push(

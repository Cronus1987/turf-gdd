// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
Math.PI*(t-o)/(r-o)):0}var fe=31,pe=20,me=(t,e=!1)=>Math.exp(e?-.5*((t-pe)/5.5)**2:-.5*((t-fe)/7)**2)*100,ut=t=>t.tMax!=null&&t.tMin!=null?me((t.
tMax+t.tMin)/2,!!t.cool):null;function Ht(t){let e=String(t||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(e);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(e),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(e),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(e),n?parseFloat(
n[1]):null)}function Dt(t,e,n){switch(e){case"g/m\xB2":return t*.1;case"kg/100 m\xB2":return t;case"kg total":return n>0?
t/n*100:null;case"mL/100 m\xB2":return t/1e3;case"L/100 m\xB2":return t;case"L total":return n>0?t/n*100:null;case"kg/ha":case"\
L/ha":return t/100;default:return null}}function Kt(t){return/^m?L/.test(t)?"L":"kg"}function _t(t,e){return t<1?`${R(t*
1e3,t<.01?1:0)} ${e==="L"?"mL":"g"}`:`${R(t,t<10?2:1)} ${e}`}function ge(t,e){let n=Ht(t.npk);if(n==null)return null;let o=Dt(t.rate,t.rateUnit,e);return o==null?null:o*n/100}function ye(t){
let e=pt(t.category).name;return e==="FERT_GRANULAR"||e==="FERT_LIQUID"}var et={OK:"OK",LOW:"LOW",OUT:"OUT"},Ct={OUT:0,LOW:1,OK:2};function Nt(t,e,n){let o=t.stockDate||"";return e>o||e===o&&Math.
floor(Number(n)/1e3)>(t.stockAt||0)}var dt=t=>t.packUnit||"kg";function Bt(t,e,n){let o=bt(n,t.zoneId??F),r=Dt(t.rate,t.
rateUnit,o);return r==null||Kt(t.rateUnit)!==dt(e)?null:r*o/100}function Wt(t,e){return dt(e)!=="L"?null:t.rateMlPer100m2*
t.areaM2/100/1e3}var zt=(t,e)=>!!t.settings.pgrProductId&&String(t.settings.pgrProductId)===String(e.id),Ot=t=>t.reduce(
(e,n)=>!e||n.date>e.date||n.date===e.date&&n.id>e.id?n:e,null);function we(t,e){if(zt(e,t)){let r=Ot(e.primo),a=r?Wt(r,t):
null;if(a>0)return a;let i=e.settings.defaultRateMl;return i>0&&dt(t)==="L"?i*J(e)/100/1e3:null}if(t.rate>0&&Kt(t.rateUnit)===
dt(t)){let r=Dt(t.rate,t.rateUnit,J(e));if(r!=null)return r*J(e)/100}let n=Ot(e.inputs.filter(r=>String(r.productId)===String(
t.id))),o=n?Bt(n,t,e):null;return o>0?o:null}function Me(t,e){if(!t||!t.stockTracked)return null;let n=0,o=0;for(let c of e.
inputs)if(String(c.productId)===String(t.id)&&Nt(t,c.date,c.id)){let d=Bt(c,t,e);d==null?o++:n+=d}if(zt(e,t)){for(let c of e.
primo)if(Nt(t,c.date,c.id)){let d=Wt(c,t);d==null?o++:n+=d}}let r=(t.stockQty||0)-n,a=!(t.lowStockAt>0),i=a?we(t,e)||0:t.
lowStockAt,s=r<=1e-9?et.OUT:r<i?et.LOW:et.OK;return{left:r,used:n,unknown:o,warnAt:i,autoWarn:a,status:s}}function be(t){
return t.products.map(e=>[e,Me(e,t)]).filter(e=>e[1]).sort((e,n)=>Ct[e[1].status]-Ct[n[1].status]||e[0].name.toLowerCase().
localeCompare(n[0].name.toLowerCase()))}function vt(t,e){return`stock-${t.id}-${e.status.toLowerCase()}-${t.stockDate||""}\
-${(t.stockQty||0).toFixed(3)}`}var S={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function xe(t,e){
let n=t*Math.atan(.151977*Math.sqrt(e+8.313659))+Math.atan(t+e)-Math.atan(e-1.676331)+.00391838*e**1.5*Math.atan(.023101*
e)-4.686035;return t-n}function $e(t,e,n){let o=[],r=S.GREEN,a=(u,f)=>{o.push(f),u.rank>r.rank&&(r=u)},i=t.temp!=null&&t.
rh!=null?xe(t.temp,t.rh):null,s=n.maxWindKmh;if(t.wind!=null){let u=t.wind;u>s?a(S.RED,`Wind ${Math.trunc(u)} km/h: drif\
t risk`):u>s*.75?a(S.AMBER,`Breezy (${Math.trunc(u)} km/h)`):u<3&&a(S.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}t.gust!=null&&(t.gust>s*1.6?a(S.RED,`Gusts to ${Math.trunc(t.gust)} km/h`):t.gust>s*1.3&&a(S.AMBER,`Gusty\
 (to ${Math.trunc(t.gust)} km/h)`)),i!=null&&(i>10?a(S.RED,`Delta T ${i.toFixed(1)}: droplets evaporate fast`):i>8?a(S.AMBER,
`Delta T ${i.toFixed(1)}: getting dry, use coarser droplets`):i<2&&(t.wind??99)<6&&a(S.AMBER,`Delta T ${i.toFixed(1)} an\
d still air: inversion likely`));let c=t.rain||0,d=t.rainProb||0;return c>=.5||d>=60?a(S.RED,`Rain likely (${Math.trunc(
d)}%)`):d>=30&&a(S.AMBER,`Chance of rain ${Math.trunc(d)}%`),e.some(u=>(u.rain||0)>=1||(u.rainProb||0)>=50)&&a(S.AMBER,"\
Rain possible within 3 h after: may wash off"),t.temp!=null&&(t.temp>=35?a(S.RED,`${Math.trunc(t.temp)}\xB0C: too hot for l\
iquids`):t.temp>=30&&a(S.AMBER,`${Math.trunc(t.temp)}\xB0C: burn risk with liquid fertiliser`)),t.wind==null&&i==null&&t.
rainProb==null&&(r=S.NONE),{hour:t,time:t.time,deltaT:i,light:r,reasons:o}}function ke(t,e,n=7,o){let r=t&&t.hourly||[];
if(!r.length)return[];let a=[...r].sort((d,u)=>d.time.localeCompare(u.time)),i=new Map(a.map((d,u)=>[d.time,u])),s=[],c=o.
slice(0,10);for(let d=0;d<n;d++){let u=y(c,d);for(let f of[!0,!1]){let p=f?e.amStartMin:e.pmStartMin,h=f?e.amEndMin:e.pmEndMin;
if(h<=p)continue;let l=[];for(let k=Math.floor(p/60);k<=Math.floor((h-1)/60);k++){let E=`${u}T${String(k).padStart(2,"0")}\
:00`,C=i.get(E);C!=null&&l.push($e(a[C],a.slice(Math.min(C+1,a.length),Math.min(C+4,a.length)),e))}let g=l.filter(k=>k.light!==
S.NONE),x=g.length?g.reduce((k,E)=>E.light.rank>k.rank?E.light:k,S.GREEN):S.NONE,b=`${y(u,Math.floor(h/1440))}T${String(
Math.floor(h/60)%24).padStart(2,"0")}:${String(h%60).padStart(2,"0")}`,w=[...new Set(g.flatMap(k=>k.reasons))],m=l.map(k=>k.
hour.wind).filter(k=>k!=null),M=l.map(k=>k.hour.gust).filter(k=>k!=null);s.push({date:u,morning:f,startMin:p,endMin:h,light:x,
hours:l,reasons:w,passed:b<o,maxWind:m.length?Math.max(...m):null,maxGust:M.length?Math.max(...M):null,label:`${Rt(p)}\u2013${Rt(
h)}`})}}return s}var De=t=>t.find(e=>!e.passed&&e.light===S.GREEN)||null,L={PGR:{id:"PGR",label:"PGR",frost:!0,key:"pgrH\
eatC"},HERBICIDE:{id:"HERBICIDE",label:"herbicide",frost:!0,key:"herbHeatC"},LIQUID:{id:"LIQUID",label:"liquid fertilise\
r",frost:!0,key:"liquidHeatC"},GRANULAR:{id:"GRANULAR",label:"granular fertiliser",frost:!1,key:"granularHeatC"}},Lt=[L.
PGR,L.HERBICIDE,L.LIQUID,L.GRANULAR],v={AFTER_DAYS:2,COOL_OFFSET:4,heatLimit:(t,e,n)=>(e[t.key]??I[t.key])-(n?4:0),rate(t,e,n,o,r){
let a=Lt.filter(c=>e!=null&&e>=v.heatLimit(c,o,r)),i=n!=null&&n<=(o.frostC??I.frostC),s=Lt.filter(c=>a.includes(c)||i&&c.
frost);return s.length?{date:t,tMax:e,tMin:n,heat:a.length>0,frost:i,holds:s}:null},forecast(t,e,n=14){if(!t.hasWeather)
return[];let o=t.forSettings(e);if(!o.forecastEnd)return[];let r=o.forecastEnd<y(o.today,n-1)?o.forecastEnd:y(o.today,n-
1);return r<o.today?[]:o.range(o.today,r).filter(a=>a.src!==_.NORMAL).map(a=>v.rate(a.date,a.tMax,a.tMin,e,o.cool)).filter(
Boolean)},clash:(t,e,n)=>n.find(o=>o.holds.includes(t)&&o.date>=e&&o.date<=y(e,v.AFTER_DAYS))||null,nextClear(t,e,n,o){if(!o)
return null;for(let r=e;r<=o;r=y(r,1))if(!v.clash(t,r,n))return r;return null},holdOf(t,e){let n=pt(t).name;return n==="\
POST_EM"?L.HERBICIDE:n==="IRON"||n==="FERT_LIQUID"?L.LIQUID:n==="FERT_GRANULAR"?e===It.LIQUID?L.LIQUID:L.GRANULAR:null},
list(t){let e=t.map(n=>n.label);return e.length<=1?e.join(""):e.slice(0,-1).join(", ")+" and "+e[e.length-1]},why(t){let e=[];
return t.heat&&t.tMax!=null&&e.push(`${Math.round(t.tMax)}\xB0C high`),t.frost&&t.tMin!=null&&e.push(`${Math.round(t.tMin)}\
\xB0C low (frost)`),e.join(", ")},clashes(t,e,n){if(!n.length)return[];let o=t.forSettings(e.settings),r=o.today,a=y(r,13),
i=o.forecastEnd?y(o.forecastEnd,-v.AFTER_DAYS):null,s=[],c=(u,f,p)=>{if(!p||p>a)return;let h=p<r?r:p,l=v.clash(u,h,n);l&&
s.push({hold:u,what:f,due:h,day:l,nextClear:v.nextClear(u,h,n,i)})},d=o.cycle(e);d.last&&c(L.PGR,"PGR",d.predicted);for(let u of o.
activeDues(e)){let f=v.holdOf(u.entry.category,u.entry.form);f&&c(f,u.entry.product,u.date)}return s.sort((u,f)=>u.due<f.
due?-1:u.due>f.due?1:0)}},A={LOW:{id:"LOW",label:"Low",rank:0,color:"#2E7D32"},MODERATE:{id:"MODERATE",label:"Moderate",
rank:1,color:"#F9A825"},HIGH:{id:"HIGH",label:"High",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"\
#9E9E9E"}},Se=20,Ae=[{id:"dollar",name:"Dollar spot",grass:"all",about:"Small straw-coloured spots the size of a coin th\
at can join into larger patches, with cobweb-like growth on dewy mornings.",source:"Smith-Kerns model (Smith et al. 2018\
, PLoS ONE): the chance of dollar spot from the 5-day average humidity and air temperature, used when that temperature i\
s 10\u201335\xB0C. High at your alert level (20% is the published action threshold), moderate from half of it. It was built on b\
entgrass, so on couch and other warm-season grass treat it as a guide.",todo:["Consider a preventive fungicide labelled \
for dollar spot before the risk peaks (check the label).","Keep the lawn fed: dollar spot is worse on nitrogen-hungry tu\
rf.","Water early in the morning, not at night, and knock the dew off (mow or drag a hose)."]},{id:"pythium",name:"Pythi\
um blight",grass:"all",about:"Greasy, dark patches that spread fast in hot, humid weather, often along drainage lines or\
 mower tracks.",source:"Nutter, Cole & Schein (1983) weather rule: a high of 30\xB0C or more, a low of 20\xB0C or more and 14+\
 hours above 90% humidity is high risk. Moderate is close to it (28\xB0C, 18\xB0C and 10 hours). Most common on ryegrass, bent\
grass and greens, less so on couch.",todo:["Water early in the morning only, and only as much as needed.","Hold off nitr\
ogen during the hot, humid spell.","Mow when the grass is dry so the mower doesn't spread it.","On valuable areas, consi\
der a preventive Pythium fungicide (check the label)."]},{id:"largepatch",name:"Large patch",grass:"warm",about:"Rhizoct\
onia on couch, buffalo, zoysia and kikuyu: orange-edged rings that can be metres wide, mostly in autumn and spring.",source:"\
Large patch (Rhizoctonia solani AG2-2 LP) is active when the soil at 6 cm is 10\u201321\xB0C and the turf stays wet. High when t\
he 3-day soil average is in that range and the last two days were wet (10+ hours above 90% humidity or 5+ mm rain), mode\
rate with one wet day or 6+ humid hours.",todo:["Water only when needed and early in the morning, so the turf doesn't st\
ay wet for long.","Avoid nitrogen in autumn as the soil cools through 20\xB0C.","Consider a preventive fungicide labelle\
d for large patch in autumn, before the soil drops below 21\xB0C (check the label).","Improve drainage and reduce thatch\
 in problem spots."]},{id:"brownpatch",name:"Brown patch",grass:"cool",about:"Rhizoctonia on ryegrass, fescue, bluegrass\
 and bentgrass: brown circular patches with a smoky ring on humid summer mornings.",source:"Brown patch (Rhizoctonia sol\
ani) needs warm, humid nights. High when the low is 20\xB0C or more with 10+ hours above 90% humidity, moderate from a 16\xB0C\
 low with 8+ hours.",todo:["Water early in the morning, not in the evening.","Go easy on nitrogen in hot, humid weather.",
"Consider a preventive fungicide labelled for brown patch (check the label)."]}];function Ee(t){let e=new Map;for(let o of t&&
t.hourly||[]){if(o.temp==null||o.rh==null)continue;let r=o.time.slice(0,10),a=e.get(r);a||e.set(r,a={n:0,t:0,rh:0,wet:0,
hi:-99,lo:99}),a.n++,a.t+=o.temp,a.rh+=o.rh,o.rh>=90&&a.wet++,a.hi=Math.max(a.hi,o.temp),a.lo=Math.min(a.lo,o.temp)}let n=new Map;
for(let[o,r]of e)r.n>=20&&n.set(o,{meanT:r.t/r.n,meanRh:r.rh/r.n,wetHrs:Math.round(r.wet*24/r.n),tMax:r.hi,tMin:r.lo});return n}
function Re(t,e){let n=-11.4041+.0894*t+.1932*e;return 1/(1+Math.exp(-n))}var j=t=>Math.round(t);function Te(t,e,n,o,r){
let a=n.get(e),i=o.get(e)||{},s={level:A.NONE,why:"No hourly weather for this day"};if(t==="dollar"){let f=[0,1,2,3,4].map(
b=>n.get(y(e,-b))).filter(Boolean);if(!a||f.length<4)return s;let p=f.reduce((b,w)=>b+w.meanT,0)/f.length,h=f.reduce((b,w)=>b+
w.meanRh,0)/f.length,l=`5-day average ${p.toFixed(1)}\xB0C and ${j(h)}% humidity`;if(p<10)return{level:A.LOW,why:`${l}: \
too cold for dollar spot`};if(p>35)return{level:A.LOW,why:`${l}: too hot for dollar spot`};let g=Re(h,p)*100,x=r.dollarSpotPct>
0?r.dollarSpotPct:Se;return{level:g>=x?A.HIGH:g>=x/2?A.MODERATE:A.LOW,pct:g,why:`${j(g)}% chance (${l})`}}if(!a)return s;
let c=i.tMax??a.tMax,d=i.tMin??a.tMin,u=a.wetHrs;if(t==="pythium"){let f=`High ${j(c)}\xB0C, low ${j(d)}\xB0C, ${u} h ab\
ove 90% humidity`;return c>=30&&d>=20&&u>=14?{level:A.HIGH,why:f}:c>=28&&d>=18&&u>=10?{level:A.MODERATE,why:f}:{level:A.
LOW,why:f}}if(t==="brownpatch"){let f=`Low ${j(d)}\xB0C, ${u} h above 90% humidity`;return d>=20&&u>=10?{level:A.HIGH,why:f}:
d>=16&&u>=8?{level:A.MODERATE,why:f}:{level:A.LOW,why:f}}if(t==="largepatch"){let f=[0,1,2].map(w=>(o.get(y(e,-w))||{}).
soil).filter(w=>w!=null);if(!f.length)return s;let p=f.reduce((w,m)=>w+m,0)/f.length,h=w=>{let m=n.get(w),M=o.get(w)||{};
return m&&m.wetHrs>=10||(M.rain||0)>=5},l=i.rain||0,g=`Soil ${p.toFixed(1)}\xB0C, ${u} h above 90% humidity${l>=1?`, ${j(
l)} mm rain`:""}`;if(p<10||p>21)return{level:A.LOW,why:`${g}: soil ${p<10?"too cold":"too warm"} for large patch`};let x=h(
e),b=h(y(e,-1));return x&&b?{level:A.HIGH,why:g}:x||b||u>=6?{level:A.MODERATE,why:g}:{level:A.LOW,why:g}}return s}function _e(t){
let e=t.settings,o=B(t)?K(t).map(s=>$t(e,s)):[e],r=o.some(s=>H(s)),a=o.some(s=>!H(s)),i=String(e.diseaseOff||"").split("\
,");return Ae.filter(s=>!i.includes(s.id)&&(s.grass==="all"||(s.grass==="cool"?r:a)))}function Ce(t,e,n,o=5,r=3){let a=Ee(
e),i=new Map((e&&e.recent||[]).map(s=>[s.date,s]));return _e(t).map(s=>{let c=[];for(let d=-r;d<=o;d++){let u=y(n,d);c.push(
{date:u,...Te(s.id,u,a,i,t.settings)})}return{disease:s,days:c}})}function Ne(t,e,n){let o=[];for(let{disease:r,days:a}of Ce(
t,e,n,3,7)){let i=a.findIndex(u=>u.date>=n&&u.level===A.HIGH);if(i<0)continue;let s=i;for(;s>0&&a[s-1].level===A.HIGH;)s--;
let c=a[i],d=c.date===n?"today":c.date===y(n,1)?"tomorrow":`from ${O.pretty(c.date)}`;o.push({key:`disease-${r.id}-${a[s].
date}`,title:`${r.name} risk high ${d}`,body:`${c.why}. ${r.todo[0]}`})}return o}var lt={couch:{grass:"Couch",minMm:20,maxMm:30,
defaultMm:25,maxRate:4.5},buffalo:{grass:"Buffalo",minMm:35,maxMm:50,defaultMm:40,maxRate:4},zoysia:{grass:"Zoysia",minMm:25,
maxMm:40,defaultMm:30,maxRate:3},kikuyu:{grass:"Kikuyu",minMm:30,maxMm:40,defaultMm:35,maxRate:6},rye:{grass:"Ryegrass",
minMm:40,maxMm:50,defaultMm:45,maxRate:4},kbg:{grass:"Kentucky blue",minMm:45,maxMm:65,defaultMm:50,maxRate:3.5},fescue:{
grass:"Tall fescue",minMm:50,maxMm:75,defaultMm:60,maxRate:4.5},bent:{grass:"Bentgrass",minMm:10,maxMm:20,defaultMm:15,maxRate:3}};function jt(t){let e=xt(t.modelPreset).id;if(e.startsWith("couch_"))return lt.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[e];return n?lt[n]:H(t)?lt.rye:
lt.couch}function Oe(t,e){let n=B(t),o=n?$t(t.settings,e):t.settings;return n&&e.mowHeightMm>0?e.mowHeightMm:(!n||!e.modelPreset)&&
t.settings.mowHeightMm>0?t.settings.mowHeightMm:jt(o).defaultMm}function ve(t,e,n){let o=t.forSettings(e.settings),r=e.settings,a=jt(r),i=e.primo.map($=>$.date).sort(),s=o.today,c=($,T)=>{
let N=null;for(let G of i)G<=$&&(N=G);let D=N?o.gddBetween(N,y($,-1)):null,Y=new Set(i),Z=[];for(let G=0,U=$;G<T;G++,U=y(
U,1)){Y.has(U)&&(D=0);let V=o.day(U);D!=null&&(D+=V.gdd);let st=D==null?1:1-.5*Ft(D,r.reapplyGdd);Z.push([V,a.maxRate*((ut(
V)??0)/100)*st])}return Z},d=c(s,7),u=d.reduce(($,T)=>$+T[1],0)/d.length,f=u<.4?null:n*.5/u,p=o.cool?30:35,h=d.map($=>ut(
$[0])).filter($=>$!=null),l=d.filter(([$])=>$.src!==_.NORMAL&&($.tMax??0)>=p).length>=2?"HEAT":d.some(([$])=>$.src!==_.NORMAL&&
($.tMin??99)<=0)?"FROST":h.length&&h.reduce(($,T)=>$+T,0)/h.length<20?"COLD":"NONE",g=l==="NONE"?null:Math.round(n*1.2),
x=tt(e.mows),b={profile:a,targetMm:n,last:x,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,intervalDays:f,stress:l,
raiseToMm:g};if(!x||!o.hasWeather)return b;let w=x.heightMm,m=w*1.5,M=y(x.date,1),k=Math.max(0,ot(M,s)+1)+60,E=0,C=w,P=null,
Q=null;for(let[$,T]of c(M,k))if(E+=T,$.date<=s&&(C=w+E),P==null&&w+E>=m&&(P=$.date,Q=$.src),P!=null&&$.date>s)break;return{
...b,heightNowMm:C,mowAtMm:m,next:P,nextSrc:Q}}var Le=(t,e)=>t.next!=null&&t.next<=e;function Jt(t,e,n){let o=t.settings,r=n.slice(0,10),a=new nt(e,o,r),i=[],s=new Set,c=(l,g,x)=>{s.has(l)||(s.add(l),i.push(
{key:l,title:g,body:x}))},d=!1,u=!1,f=[],p=[],h=B(t);for(let l of K(t)){let g=kt(t,l),x=h?`${l.name}: `:"",b=m=>h&&m===F?
"":h?`-z${l.id}`:"";if(o.primoNotify){let m=a.cycle(g);if(m.last){let M=Math.trunc(m.fraction*100),k=m.predicted?O.pretty(
m.predicted):"soon";m.fraction>=1?c(`primo-due-${m.last.id}${b(m.last.zoneId??0)}`,`${x}Time to reapply PGR`,`${Math.trunc(
m.gddSince)} of ${Math.trunc(m.threshold)} GDD since ${O.pretty(m.last.date)}. Reapply now to avoid rebound growth.`):M>=
o.warnPercent&&c(`primo-warn-${m.last.id}${b(m.last.zoneId??0)}`,`${x}PGR reapply coming up`,`${M}% of the interval used\
 (${Math.trunc(m.gddSince)}/${Math.trunc(m.threshold)} GDD). Predicted reapply: ${k}.`),m.predicted&&m.predicted<=y(r,3)&&
(d=!0)}}let w=a.activeDues(g);if(w.some(m=>m.entry.form===It.LIQUID&&m.date&&m.date<=y(r,3))&&(u=!0),o.inputNotify)for(let m of w)

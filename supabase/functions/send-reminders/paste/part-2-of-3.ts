// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
 spot preventative and winter grass pre-emergent now.`,alertKey:`autumn-${h}`,active:!0}:{title:"Autumn window closing",
body:`Soil is ${R(l,0)}\xB0C. Couch is heading into dormancy.`,alertKey:null,active:!1}:null}};function Ht(e,t){if(e<0||
t<=0)return 0;let n=t/1.3,o=1.8*n,r=2.5*n;return e<=n?Math.sin(Math.PI/2*Math.sqrt(e/n)):e<=o?Math.cos(Math.PI/2*(e-n)/(o-
n)):e<=r?-.2*Math.sin(Math.PI*(e-o)/(r-o)):0}var me=31,ge=20,ye=(e,t=!1)=>Math.exp(t?-.5*((e-ge)/5.5)**2:-.5*((e-me)/7)**2)*100,et=e=>e.tMax!=null&&e.tMin!=null?ye((e.
tMax+e.tMin)/2,!!e.cool):null;function Kt(e){let t=String(e||"").trim(),n=/^~?\s*(\d+(?:\.\d+)?)\s*-\s*\d/.exec(t);return n||(n=/(\d+(?:\.\d+)?)\s*%\s*N\b/.
exec(t),n)||(n=/\bN\s*:?\s*(\d+(?:\.\d+)?)\s*%/.exec(t),n)?parseFloat(n[1]):(n=/^(\d+(?:\.\d+)?)\s*%?$/.exec(t),n?parseFloat(
n[1]):null)}function Dt(e,t,n){switch(t){case"g/m\xB2":return e*.1;case"kg/100 m\xB2":return e;case"kg total":return n>0?
e/n*100:null;case"mL/100 m\xB2":return e/1e3;case"L/100 m\xB2":return e;case"L total":return n>0?e/n*100:null;case"kg/ha":case"\
L/ha":return e/100;default:return null}}function zt(e){return/^m?L/.test(e)?"L":"kg"}function Ct(e,t){return e<1?`${R(e*
1e3,e<.01?1:0)} ${t==="L"?"mL":"g"}`:`${R(e,e<10?2:1)} ${t}`}function we(e,t){let n=Kt(e.npk);if(n==null)return null;let o=Dt(e.rate,e.rateUnit,t);return o==null?null:o*n/100}function Me(e){
let t=mt(e.category).name;return t==="FERT_GRANULAR"||t==="FERT_LIQUID"}var nt={OK:"OK",LOW:"LOW",OUT:"OUT"},Nt={OUT:0,LOW:1,OK:2};function vt(e,t,n){let o=e.stockDate||"";return t>o||t===o&&Math.
floor(Number(n)/1e3)>(e.stockAt||0)}var ht=e=>e.packUnit||"kg";function Bt(e,t,n){let o=$t(n,e.zoneId??H),r=Dt(e.rate,e.
rateUnit,o);return r==null||zt(e.rateUnit)!==ht(t)?null:r*o/100}function Wt(e,t){return ht(t)!=="L"?null:e.rateMlPer100m2*
e.areaM2/100/1e3}var jt=(e,t)=>!!e.settings.pgrProductId&&String(e.settings.pgrProductId)===String(t.id),Ot=e=>e.reduce(
(t,n)=>!t||n.date>t.date||n.date===t.date&&n.id>t.id?n:t,null);function be(e,t){if(jt(t,e)){let r=Ot(t.primo),s=r?Wt(r,e):
null;if(s>0)return s;let i=t.settings.defaultRateMl;return i>0&&ht(e)==="L"?i*J(t)/100/1e3:null}if(e.rate>0&&zt(e.rateUnit)===
ht(e)){let r=Dt(e.rate,e.rateUnit,J(t));if(r!=null)return r*J(t)/100}let n=Ot(t.inputs.filter(r=>String(r.productId)===String(
e.id))),o=n?Bt(n,e,t):null;return o>0?o:null}function xe(e,t){if(!e||!e.stockTracked)return null;let n=0,o=0;for(let c of t.
inputs)if(String(c.productId)===String(e.id)&&vt(e,c.date,c.id)){let d=Bt(c,e,t);d==null?o++:n+=d}if(jt(t,e)){for(let c of t.
primo)if(vt(e,c.date,c.id)){let d=Wt(c,e);d==null?o++:n+=d}}let r=(e.stockQty||0)-n,s=!(e.lowStockAt>0),i=s?be(e,t)||0:e.
lowStockAt,a=r<=1e-9?nt.OUT:r<i?nt.LOW:nt.OK;return{left:r,used:n,unknown:o,warnAt:i,autoWarn:s,status:a}}function $e(e){
return e.products.map(t=>[t,xe(t,e)]).filter(t=>t[1]).sort((t,n)=>Nt[t[1].status]-Nt[n[1].status]||t[0].name.toLowerCase().
localeCompare(n[0].name.toLowerCase()))}function Gt(e,t){return`stock-${e.id}-${t.status.toLowerCase()}-${e.stockDate||""}\
-${(e.stockQty||0).toFixed(3)}`}var D={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function ke(e,t){
let n=e*Math.atan(.151977*Math.sqrt(t+8.313659))+Math.atan(e+t)-Math.atan(t-1.676331)+.00391838*t**1.5*Math.atan(.023101*
t)-4.686035;return e-n}function Se(e,t,n){let o=[],r=D.GREEN,s=(l,h)=>{o.push(h),l.rank>r.rank&&(r=l)},i=e.temp!=null&&e.
rh!=null?ke(e.temp,e.rh):null,a=n.maxWindKmh;if(e.wind!=null){let l=e.wind;l>a?s(D.RED,`Wind ${Math.trunc(l)} km/h: drif\
t risk`):l>a*.75?s(D.AMBER,`Breezy (${Math.trunc(l)} km/h)`):l<3&&s(D.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}e.gust!=null&&(e.gust>a*1.6?s(D.RED,`Gusts to ${Math.trunc(e.gust)} km/h`):e.gust>a*1.3&&s(D.AMBER,`Gusty\
 (to ${Math.trunc(e.gust)} km/h)`)),i!=null&&(i>10?s(D.RED,`Delta T ${i.toFixed(1)}: droplets evaporate fast`):i>8?s(D.AMBER,
`Delta T ${i.toFixed(1)}: getting dry, use coarser droplets`):i<2&&(e.wind??99)<6&&s(D.AMBER,`Delta T ${i.toFixed(1)} an\
d still air: inversion likely`));let c=e.rain||0,d=e.rainProb||0;return c>=.5||d>=60?s(D.RED,`Rain likely (${Math.trunc(
d)}%)`):d>=30&&s(D.AMBER,`Chance of rain ${Math.trunc(d)}%`),t.some(l=>(l.rain||0)>=1||(l.rainProb||0)>=50)&&s(D.AMBER,"\
Rain possible within 3 h after: may wash off"),e.temp!=null&&(e.temp>=35?s(D.RED,`${Math.trunc(e.temp)}\xB0C: too hot for l\
iquids`):e.temp>=30&&s(D.AMBER,`${Math.trunc(e.temp)}\xB0C: burn risk with liquid fertiliser`)),e.wind==null&&i==null&&e.
rainProb==null&&(r=D.NONE),{hour:e,time:e.time,deltaT:i,light:r,reasons:o}}function De(e,t,n=7,o){let r=e&&e.hourly||[];
if(!r.length)return[];let s=[...r].sort((d,l)=>d.time.localeCompare(l.time)),i=new Map(s.map((d,l)=>[d.time,l])),a=[],c=o.
slice(0,10);for(let d=0;d<n;d++){let l=y(c,d);for(let h of[!0,!1]){let m=h?t.amStartMin:t.pmStartMin,f=h?t.amEndMin:t.pmEndMin;
if(f<=m)continue;let u=[];for(let k=Math.floor(m/60);k<=Math.floor((f-1)/60);k++){let E=`${l}T${String(k).padStart(2,"0")}\
:00`,C=i.get(E);C!=null&&u.push(Se(s[C],s.slice(Math.min(C+1,s.length),Math.min(C+4,s.length)),t))}let g=u.filter(k=>k.light!==
D.NONE),x=g.length?g.reduce((k,E)=>E.light.rank>k.rank?E.light:k,D.GREEN):D.NONE,b=`${y(l,Math.floor(f/1440))}T${String(
Math.floor(f/60)%24).padStart(2,"0")}:${String(f%60).padStart(2,"0")}`,w=[...new Set(g.flatMap(k=>k.reasons))],p=u.map(k=>k.
hour.wind).filter(k=>k!=null),M=u.map(k=>k.hour.gust).filter(k=>k!=null);a.push({date:l,morning:h,startMin:m,endMin:f,light:x,
hours:u,reasons:w,passed:b<o,maxWind:p.length?Math.max(...p):null,maxGust:M.length?Math.max(...M):null,label:`${Tt(m)}\u2013${Tt(
f)}`})}}return a}var Ae=e=>e.find(t=>!t.passed&&t.light===D.GREEN)||null,G={PGR:{id:"PGR",label:"PGR",frost:!0,key:"pgrH\
eatC"},HERBICIDE:{id:"HERBICIDE",label:"herbicide",frost:!0,key:"herbHeatC"},LIQUID:{id:"LIQUID",label:"liquid fertilise\
r",frost:!0,key:"liquidHeatC"},GRANULAR:{id:"GRANULAR",label:"granular fertiliser",frost:!1,key:"granularHeatC"}},Pt=[G.
PGR,G.HERBICIDE,G.LIQUID,G.GRANULAR],v={AFTER_DAYS:2,COOL_OFFSET:4,heatLimit:(e,t,n)=>(t[e.key]??U[e.key])-(n?4:0),rate(e,t,n,o,r){
let s=Pt.filter(c=>t!=null&&t>=v.heatLimit(c,o,r)),i=n!=null&&n<=(o.frostC??U.frostC),a=Pt.filter(c=>s.includes(c)||i&&c.
frost);return a.length?{date:e,tMax:t,tMin:n,heat:s.length>0,frost:i,holds:a}:null},forecast(e,t,n=14){if(!e.hasWeather)
return[];let o=e.forSettings(t);if(!o.forecastEnd)return[];let r=o.forecastEnd<y(o.today,n-1)?o.forecastEnd:y(o.today,n-
1);return r<o.today?[]:o.range(o.today,r).filter(s=>s.src!==_.NORMAL).map(s=>v.rate(s.date,s.tMax,s.tMin,t,o.cool)).filter(
Boolean)},clash:(e,t,n)=>n.find(o=>o.holds.includes(e)&&o.date>=t&&o.date<=y(t,v.AFTER_DAYS))||null,nextClear(e,t,n,o){if(!o)
return null;for(let r=t;r<=o;r=y(r,1))if(!v.clash(e,r,n))return r;return null},clashesAll(e,t){let n=P(t),o=new Map;for(let r of n){
let s=st(t,r);for(let i of v.clashes(e,s,v.forecast(e,s.settings))){let a=[i.hold.id,i.what,i.due,i.day.date,i.nextClear].
join("|");o.has(a)||o.set(a,{...i,zones:[]});let c=o.get(a);c.zones.includes(r.name)||c.zones.push(r.name)}}return[...o.
values()].map(r=>r.zones.length===n.length?{...r,zones:[]}:r).sort((r,s)=>r.due<s.due?-1:r.due>s.due?1:0)},holdOf(e,t){let n=mt(
e).name;return n==="POST_EM"?G.HERBICIDE:n==="IRON"||n==="FERT_LIQUID"?G.LIQUID:n==="FERT_GRANULAR"?t===Ut.LIQUID?G.LIQUID:
G.GRANULAR:null},list(e){let t=e.map(n=>n.label);return t.length<=1?t.join(""):t.slice(0,-1).join(", ")+" and "+t[t.length-
1]},why(e){let t=[];return e.heat&&e.tMax!=null&&t.push(`${Math.round(e.tMax)}\xB0C high`),e.frost&&e.tMin!=null&&t.push(
`${Math.round(e.tMin)}\xB0C low (frost)`),t.join(", ")},clashes(e,t,n){if(!n.length)return[];let o=e.forSettings(t.settings),
r=o.today,s=y(r,13),i=o.forecastEnd?y(o.forecastEnd,-v.AFTER_DAYS):null,a=[],c=(l,h,m)=>{if(!m||m>s)return;let f=m<r?r:m,
u=v.clash(l,f,n);u&&a.push({hold:l,what:h,due:f,day:u,nextClear:v.nextClear(l,f,n,i)})},d=o.cycle(t);d.last&&c(G.PGR,"PG\
R",d.predicted);for(let l of o.activeDues(t)){let h=v.holdOf(l.entry.category,l.entry.form);h&&c(h,l.entry.product,l.date)}
return a.sort((l,h)=>l.due<h.due?-1:l.due>h.due?1:0)}},A={LOW:{id:"LOW",label:"Low",rank:0,color:"#2E7D32"},MODERATE:{id:"\
MODERATE",label:"Moderate",rank:1,color:"#F9A825"},HIGH:{id:"HIGH",label:"High",rank:2,color:"#D32F2F"},NONE:{id:"NONE",
label:"No data",rank:-1,color:"#9E9E9E"}},Ee=20,Re=[{id:"dollar",name:"Dollar spot",grass:"all",about:"Small straw-colou\
red spots the size of a coin that can join into larger patches, with cobweb-like growth on dewy mornings.",source:"Smith\
-Kerns model (Smith et al. 2018, PLoS ONE): the chance of dollar spot from the 5-day average humidity and air temperatur\
e, used when that temperature is 10\u201335\xB0C. High at your alert level (20% is the published action threshold), moderate fro\
m half of it. It was built on bentgrass, so on couch and other warm-season grass treat it as a guide.",todo:["Consider a\
 preventive fungicide labelled for dollar spot before the risk peaks (check the label).","Keep the lawn fed: dollar spot\
 is worse on nitrogen-hungry turf.","Water early in the morning, not at night, and knock the dew off (mow or drag a hose\
)."]},{id:"pythium",name:"Pythium blight",grass:"all",about:"Greasy, dark patches that spread fast in hot, humid weather\
, often along drainage lines or mower tracks.",source:"Nutter, Cole & Schein (1983) weather rule: a high of 30\xB0C or more\
, a low of 20\xB0C or more and 14+ hours above 90% humidity is high risk. Moderate is close to it (28\xB0C, 18\xB0C and 10 hours)\
. Most common on ryegrass, bentgrass and greens, less so on couch.",todo:["Water early in the morning only, and only as \
much as needed.","Hold off nitrogen during the hot, humid spell.","Mow when the grass is dry so the mower doesn't spread\
 it.","On valuable areas, consider a preventive Pythium fungicide (check the label)."]},{id:"largepatch",name:"Large pat\
ch",grass:"warm",about:"Rhizoctonia on couch, buffalo, zoysia and kikuyu: orange-edged rings that can be metres wide, mo\
stly in autumn and spring.",source:"Large patch (Rhizoctonia solani AG2-2 LP) is active when the soil at 6 cm is 10\u201321\xB0C\
 and the turf stays wet. High when the 3-day soil average is in that range and the last two days were wet (10+ hours abo\
ve 90% humidity or 5+ mm rain), moderate with one wet day or 6+ humid hours.",todo:["Water only when needed and early in\
 the morning, so the turf doesn't stay wet for long.","Avoid nitrogen in autumn as the soil cools through 20\xB0C.","Con\
sider a preventive fungicide labelled for large patch in autumn, before the soil drops below 21\xB0C (check the label).",
"Improve drainage and reduce thatch in problem spots."]},{id:"brownpatch",name:"Brown patch",grass:"cool",about:"Rhizoct\
onia on ryegrass, fescue, bluegrass and bentgrass: brown circular patches with a smoky ring on humid summer mornings.",source:"\
Brown patch (Rhizoctonia solani) needs warm, humid nights. High when the low is 20\xB0C or more with 10+ hours above 90% hu\
midity, moderate from a 16\xB0C low with 8+ hours.",todo:["Water early in the morning, not in the evening.","Go easy on \
nitrogen in hot, humid weather.","Consider a preventive fungicide labelled for brown patch (check the label)."]}];function Te(e){
let t=new Map;for(let o of e&&e.hourly||[]){if(o.temp==null||o.rh==null)continue;let r=o.time.slice(0,10),s=t.get(r);s||
t.set(r,s={n:0,t:0,rh:0,wet:0,hi:-99,lo:99}),s.n++,s.t+=o.temp,s.rh+=o.rh,o.rh>=90&&s.wet++,s.hi=Math.max(s.hi,o.temp),s.
lo=Math.min(s.lo,o.temp)}let n=new Map;for(let[o,r]of t)r.n>=20&&n.set(o,{meanT:r.t/r.n,meanRh:r.rh/r.n,wetHrs:Math.round(
r.wet*24/r.n),tMax:r.hi,tMin:r.lo});return n}function _e(e,t){let n=-11.4041+.0894*e+.1932*t;return 1/(1+Math.exp(-n))}var j=e=>Math.
round(e);function Ce(e,t,n,o,r){let s=n.get(t),i=o.get(t)||{},a={level:A.NONE,why:"No hourly weather for this day"};if(e===
"dollar"){let h=[0,1,2,3,4].map(b=>n.get(y(t,-b))).filter(Boolean);if(!s||h.length<4)return a;let m=h.reduce((b,w)=>b+w.
meanT,0)/h.length,f=h.reduce((b,w)=>b+w.meanRh,0)/h.length,u=`5-day average ${m.toFixed(1)}\xB0C and ${j(f)}% humidity`;
if(m<10)return{level:A.LOW,why:`${u}: too cold for dollar spot`};if(m>35)return{level:A.LOW,why:`${u}: too hot for dolla\
r spot`};let g=_e(f,m)*100,x=r.dollarSpotPct>0?r.dollarSpotPct:Ee;return{level:g>=x?A.HIGH:g>=x/2?A.MODERATE:A.LOW,pct:g,
why:`${j(g)}% chance (${u})`}}if(!s)return a;let c=i.tMax??s.tMax,d=i.tMin??s.tMin,l=s.wetHrs;if(e==="pythium"){let h=`H\
igh ${j(c)}\xB0C, low ${j(d)}\xB0C, ${l} h above 90% humidity`;return c>=30&&d>=20&&l>=14?{level:A.HIGH,why:h}:c>=28&&d>=
18&&l>=10?{level:A.MODERATE,why:h}:{level:A.LOW,why:h}}if(e==="brownpatch"){let h=`Low ${j(d)}\xB0C, ${l} h above 90% hu\
midity`;return d>=20&&l>=10?{level:A.HIGH,why:h}:d>=16&&l>=8?{level:A.MODERATE,why:h}:{level:A.LOW,why:h}}if(e==="largep\
atch"){let h=[0,1,2].map(w=>(o.get(y(t,-w))||{}).soil).filter(w=>w!=null);if(!h.length)return a;let m=h.reduce((w,p)=>w+
p,0)/h.length,f=w=>{let p=n.get(w),M=o.get(w)||{};return p&&p.wetHrs>=10||(M.rain||0)>=5},u=i.rain||0,g=`Soil ${m.toFixed(
1)}\xB0C, ${l} h above 90% humidity${u>=1?`, ${j(u)} mm rain`:""}`;if(m<10||m>21)return{level:A.LOW,why:`${g}: soil ${m<
10?"too cold":"too warm"} for large patch`};let x=f(t),b=f(y(t,-1));return x&&b?{level:A.HIGH,why:g}:x||b||l>=6?{level:A.
MODERATE,why:g}:{level:A.LOW,why:g}}return a}function Ne(e){let t=e.settings,o=z(e)?P(e).map(a=>St(t,a)):[t],r=o.some(a=>K(
a)),s=o.some(a=>!K(a)),i=String(t.diseaseOff||"").split(",");return Re.filter(a=>!i.includes(a.id)&&(a.grass==="all"||(a.
grass==="cool"?r:s)))}function ve(e,t,n,o=5,r=3){let s=Te(t),i=new Map((t&&t.recent||[]).map(a=>[a.date,a]));return Ne(e).
map(a=>{let c=[];for(let d=-r;d<=o;d++){let l=y(n,d);c.push({date:l,...Ce(a.id,l,s,i,e.settings)})}return{disease:a,days:c}})}
function Oe(e,t,n){let o=[];for(let{disease:r,days:s}of ve(e,t,n,3,7)){let i=s.findIndex(l=>l.date>=n&&l.level===A.HIGH);
if(i<0)continue;let a=i;for(;a>0&&s[a-1].level===A.HIGH;)a--;let c=s[i],d=c.date===n?"today":c.date===y(n,1)?"tomorrow":
`from ${O.pretty(c.date)}`;o.push({key:`disease-${r.id}-${s[a].date}`,title:`${r.name} risk high ${d}`,body:`${c.why}. ${r.
todo[0]}`})}return o}var ut={couch:{grass:"Couch",minMm:20,maxMm:30,defaultMm:25,maxRate:4.5},buffalo:{grass:"Buffalo",minMm:35,
maxMm:50,defaultMm:40,maxRate:4},zoysia:{grass:"Zoysia",minMm:25,maxMm:40,defaultMm:30,maxRate:3},kikuyu:{grass:"Kikuyu",
minMm:30,maxMm:40,defaultMm:35,maxRate:6},rye:{grass:"Ryegrass",minMm:40,maxMm:50,defaultMm:45,maxRate:4},kbg:{grass:"Ke\
ntucky blue",minMm:45,maxMm:65,defaultMm:50,maxRate:3.5},fescue:{grass:"Tall fescue",minMm:50,maxMm:75,defaultMm:60,maxRate:4.5},
bent:{grass:"Bentgrass",minMm:10,maxMm:20,defaultMm:15,maxRate:3}};function Jt(e){let t=kt(e.modelPreset).id;if(t.startsWith("couch_"))return ut.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[t];return n?ut[n]:K(e)?ut.rye:
ut.couch}function Ge(e,t){let n=z(e),o=n?St(e.settings,t):e.settings;return n&&t.mowHeightMm>0?t.mowHeightMm:(!n||!t.modelPreset)&&
e.settings.mowHeightMm>0?e.settings.mowHeightMm:Jt(o).defaultMm}function Pe(e,t,n){let o=e.forSettings(t.settings),r=t.settings,s=Jt(r),i=t.primo.map($=>$.date).sort(),a=o.today,c=($,T)=>{
let N=null;for(let I of i)I<=$&&(N=I);let S=N?o.gddBetween(N,y($,-1)):null,Q=new Set(i),Y=[];for(let I=0,F=$;I<T;I++,F=y(
F,1)){Q.has(F)&&(S=0);let V=o.day(F);S!=null&&(S+=V.gdd);let lt=S==null?1:1-.5*Ht(S,r.reapplyGdd);Y.push([V,s.maxRate*((et(
V)??0)/100)*lt])}return Y},d=c(a,7),l=d.reduce(($,T)=>$+T[1],0)/d.length,h=l<.4?null:n*.5/l,m=o.cool?30:35,f=d.map($=>et(
$[0])).filter($=>$!=null),u=d.filter(([$])=>$.src!==_.NORMAL&&($.tMax??0)>=m).length>=2?"HEAT":d.some(([$])=>$.src!==_.NORMAL&&
($.tMin??99)<=0)?"FROST":f.length&&f.reduce(($,T)=>$+T,0)/f.length<20?"COLD":"NONE",g=u==="NONE"?null:Math.round(n*1.2),
x=tt(t.mows),b={profile:s,targetMm:n,last:x,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,intervalDays:h,stress:u,
raiseToMm:g};if(!x||!o.hasWeather)return b;let w=x.heightMm,p=w*1.5,M=y(x.date,1),k=Math.max(0,rt(M,a)+1)+60,E=0,C=w,L=null,
q=null;for(let[$,T]of c(M,k))if(E+=T,$.date<=a&&(C=w+E),L==null&&w+E>=p&&(L=$.date,q=$.src),L!=null&&$.date>a)break;return{
...b,heightNowMm:C,mowAtMm:p,next:L,nextSrc:q}}var Le=(e,t)=>e.next!=null&&e.next<=t;function Zt(e,t,n){let o=e.settings,r=n.slice(0,10),s=new ot(t,o,r),i=[],a=new Set,c=(u,g,x)=>{a.has(u)||(a.add(u),i.push(
{key:u,title:g,body:x}))},d=!1,l=!1,h=[],m=[],f=z(e);for(let u of P(e)){let g=st(e,u),x=f?`${u.name}: `:"",b=p=>f&&p===H?
"":f?`-z${u.id}`:"";if(o.primoNotify){let p=s.cycle(g);if(p.last&&!p.paused){let M=Math.trunc(p.fraction*100),k=p.predicted?
O.pretty(p.predicted):"soon";p.fraction>=1?c(`primo-due-${p.last.id}${b(p.last.zoneId??0)}`,`${x}Time to reapply PGR`,`${Math.
trunc(p.gddSince)} of ${Math.trunc(p.threshold)} GDD since ${O.pretty(p.last.date)}. Reapply now to avoid rebound growth\
.`):M>=o.warnPercent&&c(`primo-warn-${p.last.id}${b(p.last.zoneId??0)}`,`${x}PGR reapply coming up`,`${M}% of the interv\

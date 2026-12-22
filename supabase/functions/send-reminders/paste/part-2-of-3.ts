// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
floor(Number(n)/1e3)>(t.stockAt||0)}var ft=t=>t.packUnit||"kg";function Ot(t,e,n){let r=Tt(n,t),o=vt(t.rate,t.rateUnit,r);
return o==null||ee(t.rateUnit)!==ft(e)?null:o*r/100}function ne(t,e){return ft(e)!=="L"?null:t.rateMlPer100m2*t.areaM2/100/
1e3}var Ct=(t,e)=>!!t.settings.pgrProductId&&String(t.settings.pgrProductId)===String(e.id),Wt=t=>t.reduce((e,n)=>!e||n.
date>e.date||n.date===e.date&&n.id>e.id?n:e,null);function oe(t,e){if(Ct(e,t)){let o=Wt(e.primo),s=o?ne(o,t):null;if(s>0)
return s;let a=e.settings.defaultRateMl;return a>0&&ft(t)==="L"?a*H(e)/100/1e3:null}if(t.rate>0&&ee(t.rateUnit)===ft(t)){
let o=vt(t.rate,t.rateUnit,H(e));if(o!=null)return o*H(e)/100}let n=Wt(e.inputs.filter(o=>String(o.productId)===String(t.
id))),r=n?Ot(n,t,e):null;return r>0?r:null}function $t(t,e){if(!t||!t.stockTracked)return null;let n=0,r=0;for(let c of e.
inputs)if(String(c.productId)===String(t.id)&&Kt(t,c.date,c.id)){let u=Ot(c,t,e);u==null?r++:n+=u}if(Ct(e,t)){for(let c of e.
primo)if(Kt(t,c.date,c.id)){let u=ne(c,t);u==null?r++:n+=u}}let o=(t.stockQty||0)-n,s=!(t.lowStockAt>0),a=s?oe(t,e)||0:t.
lowStockAt,l=o<=1e-9?Q.OUT:o<a?Q.LOW:Q.OK;return{left:o,used:n,unknown:r,warnAt:a,autoWarn:s,status:l}}function re(t){return t.
products.map(e=>[e,$t(e,t)]).filter(e=>e[1]).sort((e,n)=>Bt[e[1].status]-Bt[n[1].status]||e[0].name.toLowerCase().localeCompare(
n[0].name.toLowerCase()))}function It(t,e){return`stock-${t.id}-${e.status.toLowerCase()}-${t.stockDate||""}-${(t.stockQty||
0).toFixed(3)}`}function Lt(t,e){let n=[];for(let o of e){let s=t.products.find(c=>String(c.id)===String(o.productId));if(!s||n.some(c=>c.
product.id===s.id))continue;let a=$t(s,t);if(!a)continue;let l=Ot(o,s,t);l!=null&&a.left<l-1e-9&&n.push({product:s,left:Math.
max(0,a.left),need:l})}let r=t.products.find(o=>Ct(t,o));if(r&&!n.some(o=>o.product.id===r.id)){let o=$t(r,t),s=oe(r,t);
o&&s!=null&&o.left<s-1e-9&&n.push({product:r,left:Math.max(0,o.left),need:s})}return n}var Qe=t=>t==="kg total"||t==="L \
total",qe=(t,e)=>e.reduce((n,r)=>n+_t(t,r),0);function se(t,e,n){let r=qe(t,n),o=Tt(t,e);return{...e,areaM2:r,rate:Qe(e.
rateUnit)&&o>0?e.rate*r/o:e.rate}}var A={GREEN:{id:"GREEN",label:"Good",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},
RED:{id:"RED",label:"Poor",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function Ye(t,e){
let n=t*Math.atan(.151977*Math.sqrt(e+8.313659))+Math.atan(t+e)-Math.atan(e-1.676331)+.00391838*e**1.5*Math.atan(.023101*
e)-4.686035;return t-n}function Ve(t,e,n){let r=[],o=A.GREEN,s=(i,d)=>{r.push(d),i.rank>o.rank&&(o=i)},a=t.temp!=null&&t.
rh!=null?Ye(t.temp,t.rh):null,l=n.maxWindKmh;if(t.wind!=null){let i=t.wind;i>l?s(A.RED,`Wind ${Math.trunc(i)} km/h: drif\
t risk`):i>l*.75?s(A.AMBER,`Breezy (${Math.trunc(i)} km/h)`):i<3&&s(A.AMBER,"Near calm: possible inversion, spray can ha\
ng and drift")}t.gust!=null&&(t.gust>l*1.6?s(A.RED,`Gusts to ${Math.trunc(t.gust)} km/h`):t.gust>l*1.3&&s(A.AMBER,`Gusty\
 (to ${Math.trunc(t.gust)} km/h)`)),a!=null&&(a>10?s(A.RED,`Delta T ${a.toFixed(1)}: droplets evaporate fast`):a>8?s(A.AMBER,
`Delta T ${a.toFixed(1)}: getting dry, use coarser droplets`):a<2&&(t.wind??99)<6&&s(A.AMBER,`Delta T ${a.toFixed(1)} an\
d still air: inversion likely`));let c=t.rain||0,u=t.rainProb||0;return c>=.5||u>=60?s(A.RED,`Rain likely (${Math.trunc(
u)}%)`):u>=30&&s(A.AMBER,`Chance of rain ${Math.trunc(u)}%`),e.some(i=>(i.rain||0)>=1||(i.rainProb||0)>=50)&&s(A.AMBER,"\
Rain possible within 3 h after: may wash off"),t.temp!=null&&(t.temp>=35?s(A.RED,`${Math.trunc(t.temp)}\xB0C: too hot for l\
iquids`):t.temp>=30&&s(A.AMBER,`${Math.trunc(t.temp)}\xB0C: burn risk with liquid fertiliser`)),t.wind==null&&a==null&&t.
rainProb==null&&(o=A.NONE),{hour:t,time:t.time,deltaT:a,light:o,reasons:r}}function ae(t,e,n=7,r){let o=t&&t.hourly||[];
if(!o.length)return[];let s=[...o].sort((u,i)=>u.time.localeCompare(i.time)),a=new Map(s.map((u,i)=>[u.time,i])),l=[],c=r.
slice(0,10);for(let u=0;u<n;u++){let i=y(c,u);for(let d of[!0,!1]){let p=d?e.amStartMin:e.pmStartMin,h=d?e.amEndMin:e.pmEndMin;
if(h<=p)continue;let m=[];for(let g=Math.floor(p/60);g<=Math.floor((h-1)/60);g++){let $=`${i}T${String(g).padStart(2,"0")}\
:00`,_=a.get($);_!=null&&m.push(Ve(s[_],s.slice(Math.min(_+1,s.length),Math.min(_+4,s.length)),e))}let M=m.filter(g=>g.light!==
A.NONE),b=M.length?M.reduce((g,$)=>$.light.rank>g.rank?$.light:g,A.GREEN):A.NONE,w=`${y(i,Math.floor(h/1440))}T${String(
Math.floor(h/60)%24).padStart(2,"0")}:${String(h%60).padStart(2,"0")}`,f=[...new Set(M.flatMap(g=>g.reasons))],k=m.map(g=>g.
hour.wind).filter(g=>g!=null),x=m.map(g=>g.hour.gust).filter(g=>g!=null);l.push({date:i,morning:d,startMin:p,endMin:h,light:b,
hours:m,reasons:f,passed:w<r,maxWind:k.length?Math.max(...k):null,maxGust:x.length?Math.max(...x):null,label:`${Ft(p)}\u2013${Ft(
h)}`})}}return l}var ie=t=>t.find(e=>!e.passed&&e.light===A.GREEN)||null,C={PGR:{id:"PGR",label:"PGR",frost:!0,key:"pgrH\
eatC"},HERBICIDE:{id:"HERBICIDE",label:"herbicide",frost:!0,key:"herbHeatC"},LIQUID:{id:"LIQUID",label:"liquid fertilise\
r",frost:!0,key:"liquidHeatC"},GRANULAR:{id:"GRANULAR",label:"granular fertiliser",frost:!1,key:"granularHeatC"}},Jt=[C.
PGR,C.HERBICIDE,C.LIQUID,C.GRANULAR],P={AFTER_DAYS:2,COOL_OFFSET:4,heatLimit:(t,e,n)=>(e[t.key]??U[t.key])-(n?4:0),rate(t,e,n,r,o){
let s=Jt.filter(c=>e!=null&&e>=P.heatLimit(c,r,o)),a=n!=null&&n<=(r.frostC??U.frostC),l=Jt.filter(c=>s.includes(c)||a&&c.
frost);return l.length?{date:t,tMax:e,tMin:n,heat:s.length>0,frost:a,holds:l}:null},forecast(t,e,n=14){if(!t.hasWeather)
return[];let r=t.forSettings(e);if(!r.forecastEnd)return[];let o=r.forecastEnd<y(r.today,n-1)?r.forecastEnd:y(r.today,n-
1);return o<r.today?[]:r.range(r.today,o).filter(s=>s.src!==N.NORMAL).map(s=>P.rate(s.date,s.tMax,s.tMin,e,r.cool)).filter(
Boolean)},clash:(t,e,n)=>n.find(r=>r.holds.includes(t)&&r.date>=e&&r.date<=y(e,P.AFTER_DAYS))||null,nextClear(t,e,n,r){if(!r)
return null;for(let o=e;o<=r;o=y(o,1))if(!P.clash(t,o,n))return o;return null},holdOf(t,e){let n=K(t).name;return n==="P\
OST_EM"?C.HERBICIDE:n==="IRON"||n==="FERT_LIQUID"?C.LIQUID:n==="FERT_GRANULAR"?e===q.LIQUID?C.LIQUID:C.GRANULAR:null},list(t){
let e=t.map(n=>n.label);return e.length<=1?e.join(""):e.slice(0,-1).join(", ")+" and "+e[e.length-1]},why(t){let e=[];return t.
heat&&t.tMax!=null&&e.push(`${Math.round(t.tMax)}\xB0C high`),t.frost&&t.tMin!=null&&e.push(`${Math.round(t.tMin)}\xB0C low\
 (frost)`),e.join(", ")}},R={LOW:{id:"LOW",label:"Low",rank:0,color:"#2E7D32"},MODERATE:{id:"MODERATE",label:"Moderate",
rank:1,color:"#F9A825"},HIGH:{id:"HIGH",label:"High",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"\
#9E9E9E"}},Xe=20,je=[{id:"dollar",name:"Dollar spot",grass:"all",about:"Small straw-coloured spots the size of a coin th\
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
"Consider a preventive fungicide labelled for brown patch (check the label)."]}];function tn(t){let e=new Map;for(let r of t&&
t.hourly||[]){if(r.temp==null||r.rh==null)continue;let o=r.time.slice(0,10),s=e.get(o);s||e.set(o,s={n:0,t:0,rh:0,wet:0,
hi:-99,lo:99}),s.n++,s.t+=r.temp,s.rh+=r.rh,r.rh>=90&&s.wet++,s.hi=Math.max(s.hi,r.temp),s.lo=Math.min(s.lo,r.temp)}let n=new Map;
for(let[r,o]of e)o.n>=20&&n.set(r,{meanT:o.t/o.n,meanRh:o.rh/o.n,wetHrs:Math.round(o.wet*24/o.n),tMax:o.hi,tMin:o.lo});return n}
function en(t,e){let n=-11.4041+.0894*t+.1932*e;return 1/(1+Math.exp(-n))}var Z=t=>Math.round(t);function nn(t,e,n,r,o){
let s=n.get(e),a=r.get(e)||{},l={level:R.NONE,why:"No hourly weather for this day"};if(t==="dollar"){let d=[0,1,2,3,4].map(
w=>n.get(y(e,-w))).filter(Boolean);if(!s||d.length<4)return l;let p=d.reduce((w,f)=>w+f.meanT,0)/d.length,h=d.reduce((w,f)=>w+
f.meanRh,0)/d.length,m=`5-day average ${p.toFixed(1)}\xB0C and ${Z(h)}% humidity`;if(p<10)return{level:R.LOW,why:`${m}: \
too cold for dollar spot`};if(p>35)return{level:R.LOW,why:`${m}: too hot for dollar spot`};let M=en(h,p)*100,b=o.dollarSpotPct>
0?o.dollarSpotPct:Xe;return{level:M>=b?R.HIGH:M>=b/2?R.MODERATE:R.LOW,pct:M,why:`${Z(M)}% chance (${m})`}}if(!s)return l;
let c=a.tMax??s.tMax,u=a.tMin??s.tMin,i=s.wetHrs;if(t==="pythium"){let d=`High ${Z(c)}\xB0C, low ${Z(u)}\xB0C, ${i} h ab\
ove 90% humidity`;return c>=30&&u>=20&&i>=14?{level:R.HIGH,why:d}:c>=28&&u>=18&&i>=10?{level:R.MODERATE,why:d}:{level:R.
LOW,why:d}}if(t==="brownpatch"){let d=`Low ${Z(u)}\xB0C, ${i} h above 90% humidity`;return u>=20&&i>=10?{level:R.HIGH,why:d}:
u>=16&&i>=8?{level:R.MODERATE,why:d}:{level:R.LOW,why:d}}if(t==="largepatch"){let d=[0,1,2].map(f=>(r.get(y(e,-f))||{}).
soil).filter(f=>f!=null);if(!d.length)return l;let p=d.reduce((f,k)=>f+k,0)/d.length,h=f=>{let k=n.get(f),x=r.get(f)||{};
return k&&k.wetHrs>=10||(x.rain||0)>=5},m=a.rain||0,M=`Soil ${p.toFixed(1)}\xB0C, ${i} h above 90% humidity${m>=1?`, ${Z(
m)} mm rain`:""}`;if(p<10||p>21)return{level:R.LOW,why:`${M}: soil ${p<10?"too cold":"too warm"} for large patch`};let b=h(
e),w=h(y(e,-1));return b&&w?{level:R.HIGH,why:M}:b||w||i>=6?{level:R.MODERATE,why:M}:{level:R.LOW,why:M}}return l}function on(t){
let e=t.settings,r=et(t)?z(t).map(l=>Rt(e,l)):[e],o=r.some(l=>B(l)),s=r.some(l=>!B(l)),a=String(e.diseaseOff||"").split(
",");return je.filter(l=>!a.includes(l.id)&&(l.grass==="all"||(l.grass==="cool"?o:s)))}function rn(t,e,n,r=5,o=3){let s=tn(
e),a=new Map((e&&e.recent||[]).map(l=>[l.date,l]));return on(t).map(l=>{let c=[];for(let u=-o;u<=r;u++){let i=y(n,u);c.push(
{date:i,...nn(l.id,i,s,a,t.settings)})}return{disease:l,days:c}})}var le=30,Zt=2;function ce(t,e,n,r=[]){let o=[];for(let{
disease:s,days:a}of rn(t,e,n,3,le-4)){let l=a.findIndex(m=>m.date>=n&&m.level===R.HIGH);if(l<0)continue;let c=l;for(let m=l-
1;m>=0&&c-m<=Zt+1;m--)a[m].level===R.HIGH&&(c=m);let u=a[l],i=`disease-${s.id}-`,d=y(a[c].date,-Zt-1),p=[...(t.marks||[]).
map(m=>m.key),...r].find(m=>m.startsWith(i)&&m.slice(i.length)>=d)||i+u.date,h=u.date===n?"today":u.date===y(n,1)?"tomor\
row":`from ${F.pretty(u.date)}`;o.push({key:p,title:`${s.name} risk high ${h}`,why:u.why,todo:s.todo[0]})}return o}var lt={
couch:{grass:"Couch",minMm:20,maxMm:30,defaultMm:25,maxRate:4.5},buffalo:{grass:"Buffalo",minMm:35,maxMm:50,defaultMm:40,
maxRate:4},zoysia:{grass:"Zoysia",minMm:25,maxMm:40,defaultMm:30,maxRate:3},kikuyu:{grass:"Kikuyu",minMm:30,maxMm:40,defaultMm:35,
maxRate:6},rye:{grass:"Ryegrass",minMm:40,maxMm:50,defaultMm:45,maxRate:4},kbg:{grass:"Kentucky blue",minMm:45,maxMm:65,
defaultMm:50,maxRate:3.5},fescue:{grass:"Tall fescue",minMm:50,maxMm:75,defaultMm:60,maxRate:4.5},bent:{grass:"Bentgrass",
minMm:10,maxMm:20,defaultMm:15,maxRate:3}};function ue(t){let e=Et(t.modelPreset).id;if(e.startsWith("couch_"))return lt.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[e];return n?lt[n]:B(t)?lt.rye:
lt.couch}function de(t,e){let n=et(t),r=n?Rt(t.settings,e):t.settings;return n&&e.mowHeightMm>0?e.mowHeightMm:(!n||!e.modelPreset)&&
t.settings.mowHeightMm>0?t.settings.mowHeightMm:ue(r).defaultMm}function he(t,e,n){let r=t.forSettings(e.settings),o=e.settings,s=ue(o),a=e.primo.map(S=>S.date).sort(),l=r.today,c=(S,E)=>{
let L=null;for(let X of a)X<=S&&(L=X);let G=L?r.gddBetween(L,y(S,-1)):null,V=new Set(a),st=[];for(let X=0,at=S;X<E;X++,at=
y(at,1)){V.has(at)&&(G=0);let bt=r.day(at);G!=null&&(G+=bt.gdd);let Ie=G==null?1:1-.5*jt(G,o.reapplyGdd);st.push([bt,s.maxRate*
((tt(bt)??0)/100)*Ie])}return st},u=c(l,7),i=u.reduce((S,E)=>S+E[1],0)/u.length,d=i<.4?null:n*.5/i,p=r.cool?30:35,h=u.map(
S=>tt(S[0])).filter(S=>S!=null),m=u.filter(([S])=>S.src!==N.NORMAL&&(S.tMax??0)>=p).length>=2?"HEAT":u.some(([S])=>S.src!==
N.NORMAL&&(S.tMin??99)<=0)?"FROST":h.length&&h.reduce((S,E)=>S+E,0)/h.length<20?"COLD":"NONE",M=m==="NONE"?null:Math.round(
n*1.2),b=ut(e.mows),w={profile:s,targetMm:n,last:b,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,intervalDays:d,stress:m,
raiseToMm:M};if(!b||!r.hasWeather)return w;let f=b.heightMm,k=f*1.5,x=y(b.date,1),g=Math.max(0,mt(x,l)+1)+60,$=0,_=f,D=null,
T=null;for(let[S,E]of c(x,g))if($+=E,S.date<=l&&(_=f+$),D==null&&f+$>=k&&(D=S.date,T=S.src),D!=null&&S.date>l)break;return{
...w,heightNowMm:_,mowAtMm:k,next:D,nextSrc:T}}var fe="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",pt=t=>Number(t).toFixed(4);function pe(t){
let e=t.daily;if(!e)return[];let n=(r,o)=>e[r]?e[r][o]??null:void 0;return e.time.map((r,o)=>{let s={date:r,tMax:e.temperature_2m_max[o],
tMin:e.temperature_2m_min[o],rain:e.precipitation_sum[o],et0:e.et0_fao_evapotranspiration[o]};return e.weather_code?Object.
assign(s,{code:n("weather_code",o),rainProb:n("precipitation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("\
wind_gusts_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}):e.wind_speed_10m_max&&Object.assign(s,{wind:n("wind_\
speed_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}),s})}var sn="weather_code,precipitation_probability_max,wi\
nd_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function me(t){let e=await fetch(t);if(!e.ok)throw new Error(
`Weather service error ${e.status}`);return e.json()}async function ge(t,e){let n=await me(`https://api.open-meteo.com/v\
1/forecast?latitude=${pt(t)}&longitude=${pt(e)}&daily=${fe},${sn}&hourly=soil_temperature_6cm,temperature_2m,relative_hu\
midity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_\
2m&past_days=92&forecast_days=16&timezone=auto`),r=pe(n),o=new Map,s=[],a=n.hourly||{time:[]},c=(n.current&&n.current.time?
n.current.time:gt(n.timezone)).slice(0,10),u=y(c,-le),i=y(c,15);a.time.forEach((d,p)=>{let h=a.soil_temperature_6cm[p];if(h!=
null){let M=d.slice(0,10);o.has(M)||o.set(M,[]),o.get(M).push(h)}let m=d.slice(0,10);m>=u&&m<=i&&s.push({time:d,temp:a.temperature_2m[p],
rh:a.relative_humidity_2m[p],wind:a.wind_speed_10m[p],gust:a.wind_gusts_10m[p],rainProb:a.precipitation_probability[p],rain:a.
precipitation[p]})});for(let d of r){let p=o.get(d.date);p&&p.length>=12&&(d.soil=p.reduce((h,m)=>h+m,0)/p.length)}return{
days:r,currentTemp:n.current?n.current.temperature_2m:null,hours:s,timezone:n.timezone,today:c}}var an="wind_speed_10m_m\
ax,wind_direction_10m_dominant";async function ye(t,e,n,r){let o=await me(`https://archive-api.open-meteo.com/v1/archive?latitude=${pt(t)}&longitude=${pt(
e)}&start_date=${n}&end_date=${r}&daily=${fe},${an}&wind_speed_unit=kmh&timezone=auto`);return pe(o).filter(s=>s.tMax!=null&&
s.tMin!=null)}var Qt={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},nt=t=>Qt[t.kind]||Qt.FERT,ln=t=>t.endDate||t.date;var cn=t=>t<0?9:3,un=t=>t.nSeasonStartMonth>=1&&t.nSeasonStartMonth<=12?t.nSeasonStartMonth:cn(t.latitude);var dn=t=>Math.round(t*1e3)/1e3;function hn(t,e){let n=Nt(e||"");return!(n>0)||!(t>0)?null:dn(t/(n/100)*10)}var Gt=(t,e)=>t===e||t===O||e===O;function fn(t,e,n=t.date){if(t.kind==="PGR")return null;if(t.loggedId){let a=e.find(l=>l.
id===t.loggedId);if(a)return a}let r=nt(t).categories,o=null,s=99;for(let a of e){if(!r.includes(K(a.category).name)||!Gt(
a.zoneId??0,t.zoneId??0))continue;let l=Math.abs(mt(n,a.date));l<=14&&l<s&&(o=a,s=l)}return o}function pn(t,e){if(!e.soil||
e.kind!=="PRE_EM")return{date:e.date,basis:null};let n=e.soil==="spring",r=t.range(y(e.date,-60),y(e.date,75)).filter(l=>l.
soil!=null&&l.src!==N.NORMAL);if(r.length<5)return{date:e.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let o=l=>{let c=r.slice(Math.max(0,l-4),l+1);return c.reduce((u,i)=>u+i.soil,0)/c.length};for(let l=4;l<
r.length;l++)if(n?o(l)>=13:o(l)<=21){let c=r[l].date,u=c>t.today;return{date:c,basis:`${n?u?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":u?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${F.pretty(c)}`}}let s=r[r.
length-1],a=Math.round(o(r.length-1));return{date:s.date>=e.date?y(s.date,1):e.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${a}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${a}\xB0C)`}}function we(t,e,n=14,r=14){let o=t.today,
s=[],a=u=>!yt(e,u.zoneId??0),l=e.inputs.filter(a),c=e.primo.filter(a);for(let u of e.plan||[]){let i=pn(t,u);if(!(i.date<
y(o,-r)||i.date>y(o,n))){if(u.kind==="PGR"){if(c.some(d=>Gt(d.zoneId??0,u.zoneId??0)&&d.date>=u.date&&d.date<=ln(u)))continue}else if(fn(
u,l,i.date))continue;s.push({item:u,date:i.date,basis:i.basis})}}return s.sort((u,i)=>u.date.localeCompare(i.date))}function Me(t,e){
let n=t.map(o=>({...o,plan:null})),r=[];for(let o of e){let s=nt(o.item).categories,a=n.find(l=>!l.plan&&l.date&&s.includes(
K(l.entry.category).name)&&Gt(l.entry.zoneId??0,o.item.zoneId??0)&&Math.abs(mt(l.date,o.date))<=14);a?a.plan=o:r.push(o)}

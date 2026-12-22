// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
floor(Number(n)/1e3)>(t.stockAt||0)}var ft=t=>t.packUnit||"kg";function Nt(t,e,n){let r=$t(n,t.zoneId??v),o=Tt(t.rate,t.
rateUnit,r);return o==null||jt(t.rateUnit)!==ft(e)?null:o*r/100}function te(t,e){return ft(e)!=="L"?null:t.rateMlPer100m2*
t.areaM2/100/1e3}var vt=(t,e)=>!!t.settings.pgrProductId&&String(t.settings.pgrProductId)===String(e.id),Bt=t=>t.reduce(
(e,n)=>!e||n.date>e.date||n.date===e.date&&n.id>e.id?n:e,null);function ee(t,e){if(vt(e,t)){let o=Bt(e.primo),s=o?te(o,t):
null;if(s>0)return s;let a=e.settings.defaultRateMl;return a>0&&ft(t)==="L"?a*H(e)/100/1e3:null}if(t.rate>0&&jt(t.rateUnit)===
ft(t)){let o=Tt(t.rate,t.rateUnit,H(e));if(o!=null)return o*H(e)/100}let n=Bt(e.inputs.filter(o=>String(o.productId)===String(
t.id))),r=n?Nt(n,t,e):null;return r>0?r:null}function At(t,e){if(!t||!t.stockTracked)return null;let n=0,r=0;for(let c of e.
inputs)if(String(c.productId)===String(t.id)&&Kt(t,c.date,c.id)){let u=Nt(c,t,e);u==null?r++:n+=u}if(vt(e,t)){for(let c of e.
primo)if(Kt(t,c.date,c.id)){let u=te(c,t);u==null?r++:n+=u}}let o=(t.stockQty||0)-n,s=!(t.lowStockAt>0),a=s?ee(t,e)||0:t.
lowStockAt,i=o<=1e-9?Z.OUT:o<a?Z.LOW:Z.OK;return{left:o,used:n,unknown:r,warnAt:a,autoWarn:s,status:i}}function ne(t){return t.
products.map(e=>[e,At(e,t)]).filter(e=>e[1]).sort((e,n)=>Ht[e[1].status]-Ht[n[1].status]||e[0].name.toLowerCase().localeCompare(
n[0].name.toLowerCase()))}function Ct(t,e){return`stock-${t.id}-${e.status.toLowerCase()}-${t.stockDate||""}-${(t.stockQty||
0).toFixed(3)}`}function Ot(t,e){let n=[];for(let o of e){let s=t.products.find(c=>String(c.id)===String(o.productId));if(!s||n.some(c=>c.
product.id===s.id))continue;let a=At(s,t);if(!a)continue;let i=Nt(o,s,t);i!=null&&a.left<i-1e-9&&n.push({product:s,left:Math.
max(0,a.left),need:i})}let r=t.products.find(o=>vt(t,o));if(r&&!n.some(o=>o.product.id===r.id)){let o=At(r,t),s=ee(r,t);
o&&s!=null&&o.left<s-1e-9&&n.push({product:r,left:Math.max(0,o.left),need:s})}return n}var A={GREEN:{id:"GREEN",label:"G\
ood",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},RED:{id:"RED",label:"Poor",rank:2,
color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function We(t,e){let n=t*Math.atan(.151977*Math.
sqrt(e+8.313659))+Math.atan(t+e)-Math.atan(e-1.676331)+.00391838*e**1.5*Math.atan(.023101*e)-4.686035;return t-n}function Je(t,e,n){
let r=[],o=A.GREEN,s=(l,d)=>{r.push(d),l.rank>o.rank&&(o=l)},a=t.temp!=null&&t.rh!=null?We(t.temp,t.rh):null,i=n.maxWindKmh;
if(t.wind!=null){let l=t.wind;l>i?s(A.RED,`Wind ${Math.trunc(l)} km/h: drift risk`):l>i*.75?s(A.AMBER,`Breezy (${Math.trunc(
l)} km/h)`):l<3&&s(A.AMBER,"Near calm: possible inversion, spray can hang and drift")}t.gust!=null&&(t.gust>i*1.6?s(A.RED,
`Gusts to ${Math.trunc(t.gust)} km/h`):t.gust>i*1.3&&s(A.AMBER,`Gusty (to ${Math.trunc(t.gust)} km/h)`)),a!=null&&(a>10?
s(A.RED,`Delta T ${a.toFixed(1)}: droplets evaporate fast`):a>8?s(A.AMBER,`Delta T ${a.toFixed(1)}: getting dry, use coa\
rser droplets`):a<2&&(t.wind??99)<6&&s(A.AMBER,`Delta T ${a.toFixed(1)} and still air: inversion likely`));let c=t.rain||
0,u=t.rainProb||0;return c>=.5||u>=60?s(A.RED,`Rain likely (${Math.trunc(u)}%)`):u>=30&&s(A.AMBER,`Chance of rain ${Math.
trunc(u)}%`),e.some(l=>(l.rain||0)>=1||(l.rainProb||0)>=50)&&s(A.AMBER,"Rain possible within 3 h after: may wash off"),t.
temp!=null&&(t.temp>=35?s(A.RED,`${Math.trunc(t.temp)}\xB0C: too hot for liquids`):t.temp>=30&&s(A.AMBER,`${Math.trunc(t.
temp)}\xB0C: burn risk with liquid fertiliser`)),t.wind==null&&a==null&&t.rainProb==null&&(o=A.NONE),{hour:t,time:t.time,
deltaT:a,light:o,reasons:r}}function oe(t,e,n=7,r){let o=t&&t.hourly||[];if(!o.length)return[];let s=[...o].sort((u,l)=>u.
time.localeCompare(l.time)),a=new Map(s.map((u,l)=>[u.time,l])),i=[],c=r.slice(0,10);for(let u=0;u<n;u++){let l=w(c,u);for(let d of[
!0,!1]){let f=d?e.amStartMin:e.pmStartMin,h=d?e.amEndMin:e.pmEndMin;if(h<=f)continue;let p=[];for(let y=Math.floor(f/60);y<=
Math.floor((h-1)/60);y++){let E=`${l}T${String(y).padStart(2,"0")}:00`,$=a.get(E);$!=null&&p.push(Je(s[$],s.slice(Math.min(
$+1,s.length),Math.min($+4,s.length)),e))}let k=p.filter(y=>y.light!==A.NONE),M=k.length?k.reduce((y,E)=>E.light.rank>y.
rank?E.light:y,A.GREEN):A.NONE,g=`${w(l,Math.floor(h/1440))}T${String(Math.floor(h/60)%24).padStart(2,"0")}:${String(h%60).
padStart(2,"0")}`,m=[...new Set(k.flatMap(y=>y.reasons))],b=p.map(y=>y.hour.wind).filter(y=>y!=null),x=p.map(y=>y.hour.gust).
filter(y=>y!=null);i.push({date:l,morning:d,startMin:f,endMin:h,light:M,hours:p,reasons:m,passed:g<r,maxWind:b.length?Math.
max(...b):null,maxGust:x.length?Math.max(...x):null,label:`${Ft(f)}\u2013${Ft(h)}`})}}return i}var re=t=>t.find(e=>!e.passed&&
e.light===A.GREEN)||null,C={PGR:{id:"PGR",label:"PGR",frost:!0,key:"pgrHeatC"},HERBICIDE:{id:"HERBICIDE",label:"herbicid\
e",frost:!0,key:"herbHeatC"},LIQUID:{id:"LIQUID",label:"liquid fertiliser",frost:!0,key:"liquidHeatC"},GRANULAR:{id:"GRA\
NULAR",label:"granular fertiliser",frost:!1,key:"granularHeatC"}},Wt=[C.PGR,C.HERBICIDE,C.LIQUID,C.GRANULAR],I={AFTER_DAYS:2,
COOL_OFFSET:4,heatLimit:(t,e,n)=>(e[t.key]??U[t.key])-(n?4:0),rate(t,e,n,r,o){let s=Wt.filter(c=>e!=null&&e>=I.heatLimit(
c,r,o)),a=n!=null&&n<=(r.frostC??U.frostC),i=Wt.filter(c=>s.includes(c)||a&&c.frost);return i.length?{date:t,tMax:e,tMin:n,
heat:s.length>0,frost:a,holds:i}:null},forecast(t,e,n=14){if(!t.hasWeather)return[];let r=t.forSettings(e);if(!r.forecastEnd)
return[];let o=r.forecastEnd<w(r.today,n-1)?r.forecastEnd:w(r.today,n-1);return o<r.today?[]:r.range(r.today,o).filter(s=>s.
src!==T.NORMAL).map(s=>I.rate(s.date,s.tMax,s.tMin,e,r.cool)).filter(Boolean)},clash:(t,e,n)=>n.find(r=>r.holds.includes(
t)&&r.date>=e&&r.date<=w(e,I.AFTER_DAYS))||null,nextClear(t,e,n,r){if(!r)return null;for(let o=e;o<=r;o=w(o,1))if(!I.clash(
t,o,n))return o;return null},holdOf(t,e){let n=tt(t).name;return n==="POST_EM"?C.HERBICIDE:n==="IRON"||n==="FERT_LIQUID"?
C.LIQUID:n==="FERT_GRANULAR"?e===j.LIQUID?C.LIQUID:C.GRANULAR:null},list(t){let e=t.map(n=>n.label);return e.length<=1?e.
join(""):e.slice(0,-1).join(", ")+" and "+e[e.length-1]},why(t){let e=[];return t.heat&&t.tMax!=null&&e.push(`${Math.round(
t.tMax)}\xB0C high`),t.frost&&t.tMin!=null&&e.push(`${Math.round(t.tMin)}\xB0C low (frost)`),e.join(", ")}},_={LOW:{id:"\
LOW",label:"Low",rank:0,color:"#2E7D32"},MODERATE:{id:"MODERATE",label:"Moderate",rank:1,color:"#F9A825"},HIGH:{id:"HIGH",
label:"High",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}},Ze=20,Qe=[{id:"dollar",name:"\
Dollar spot",grass:"all",about:"Small straw-coloured spots the size of a coin that can join into larger patches, with co\
bweb-like growth on dewy mornings.",source:"Smith-Kerns model (Smith et al. 2018, PLoS ONE): the chance of dollar spot f\
rom the 5-day average humidity and air temperature, used when that temperature is 10\u201335\xB0C. High at your alert level (20%\
 is the published action threshold), moderate from half of it. It was built on bentgrass, so on couch and other warm-sea\
son grass treat it as a guide.",todo:["Consider a preventive fungicide labelled for dollar spot before the risk peaks (c\
heck the label).","Keep the lawn fed: dollar spot is worse on nitrogen-hungry turf.","Water early in the morning, not at\
 night, and knock the dew off (mow or drag a hose)."]},{id:"pythium",name:"Pythium blight",grass:"all",about:"Greasy, da\
rk patches that spread fast in hot, humid weather, often along drainage lines or mower tracks.",source:"Nutter, Cole & S\
chein (1983) weather rule: a high of 30\xB0C or more, a low of 20\xB0C or more and 14+ hours above 90% humidity is high risk. \
Moderate is close to it (28\xB0C, 18\xB0C and 10 hours). Most common on ryegrass, bentgrass and greens, less so on couch.",
todo:["Water early in the morning only, and only as much as needed.","Hold off nitrogen during the hot, humid spell.","M\
ow when the grass is dry so the mower doesn't spread it.","On valuable areas, consider a preventive Pythium fungicide (c\
heck the label)."]},{id:"largepatch",name:"Large patch",grass:"warm",about:"Rhizoctonia on couch, buffalo, zoysia and ki\
kuyu: orange-edged rings that can be metres wide, mostly in autumn and spring.",source:"Large patch (Rhizoctonia solani \
AG2-2 LP) is active when the soil at 6 cm is 10\u201321\xB0C and the turf stays wet. High when the 3-day soil average is in that\
 range and the last two days were wet (10+ hours above 90% humidity or 5+ mm rain), moderate with one wet day or 6+ humi\
d hours.",todo:["Water only when needed and early in the morning, so the turf doesn't stay wet for long.","Avoid nitroge\
n in autumn as the soil cools through 20\xB0C.","Consider a preventive fungicide labelled for large patch in autumn, bef\
ore the soil drops below 21\xB0C (check the label).","Improve drainage and reduce thatch in problem spots."]},{id:"brown\
patch",name:"Brown patch",grass:"cool",about:"Rhizoctonia on ryegrass, fescue, bluegrass and bentgrass: brown circular p\
atches with a smoky ring on humid summer mornings.",source:"Brown patch (Rhizoctonia solani) needs warm, humid nights. H\
igh when the low is 20\xB0C or more with 10+ hours above 90% humidity, moderate from a 16\xB0C low with 8+ hours.",todo:[
"Water early in the morning, not in the evening.","Go easy on nitrogen in hot, humid weather.","Consider a preventive fu\
ngicide labelled for brown patch (check the label)."]}];function qe(t){let e=new Map;for(let r of t&&t.hourly||[]){if(r.
temp==null||r.rh==null)continue;let o=r.time.slice(0,10),s=e.get(o);s||e.set(o,s={n:0,t:0,rh:0,wet:0,hi:-99,lo:99}),s.n++,
s.t+=r.temp,s.rh+=r.rh,r.rh>=90&&s.wet++,s.hi=Math.max(s.hi,r.temp),s.lo=Math.min(s.lo,r.temp)}let n=new Map;for(let[r,o]of e)
o.n>=20&&n.set(r,{meanT:o.t/o.n,meanRh:o.rh/o.n,wetHrs:Math.round(o.wet*24/o.n),tMax:o.hi,tMin:o.lo});return n}function Ye(t,e){
let n=-11.4041+.0894*t+.1932*e;return 1/(1+Math.exp(-n))}var J=t=>Math.round(t);function Ve(t,e,n,r,o){let s=n.get(e),a=r.
get(e)||{},i={level:_.NONE,why:"No hourly weather for this day"};if(t==="dollar"){let d=[0,1,2,3,4].map(g=>n.get(w(e,-g))).
filter(Boolean);if(!s||d.length<4)return i;let f=d.reduce((g,m)=>g+m.meanT,0)/d.length,h=d.reduce((g,m)=>g+m.meanRh,0)/d.
length,p=`5-day average ${f.toFixed(1)}\xB0C and ${J(h)}% humidity`;if(f<10)return{level:_.LOW,why:`${p}: too cold for d\
ollar spot`};if(f>35)return{level:_.LOW,why:`${p}: too hot for dollar spot`};let k=Ye(h,f)*100,M=o.dollarSpotPct>0?o.dollarSpotPct:
Ze;return{level:k>=M?_.HIGH:k>=M/2?_.MODERATE:_.LOW,pct:k,why:`${J(k)}% chance (${p})`}}if(!s)return i;let c=a.tMax??s.tMax,
u=a.tMin??s.tMin,l=s.wetHrs;if(t==="pythium"){let d=`High ${J(c)}\xB0C, low ${J(u)}\xB0C, ${l} h above 90% humidity`;return c>=
30&&u>=20&&l>=14?{level:_.HIGH,why:d}:c>=28&&u>=18&&l>=10?{level:_.MODERATE,why:d}:{level:_.LOW,why:d}}if(t==="brownpatc\
h"){let d=`Low ${J(u)}\xB0C, ${l} h above 90% humidity`;return u>=20&&l>=10?{level:_.HIGH,why:d}:u>=16&&l>=8?{level:_.MODERATE,
why:d}:{level:_.LOW,why:d}}if(t==="largepatch"){let d=[0,1,2].map(m=>(r.get(w(e,-m))||{}).soil).filter(m=>m!=null);if(!d.
length)return i;let f=d.reduce((m,b)=>m+b,0)/d.length,h=m=>{let b=n.get(m),x=r.get(m)||{};return b&&b.wetHrs>=10||(x.rain||
0)>=5},p=a.rain||0,k=`Soil ${f.toFixed(1)}\xB0C, ${l} h above 90% humidity${p>=1?`, ${J(p)} mm rain`:""}`;if(f<10||f>21)
return{level:_.LOW,why:`${k}: soil ${f<10?"too cold":"too warm"} for large patch`};let M=h(e),g=h(w(e,-1));return M&&g?{
level:_.HIGH,why:k}:M||g||l>=6?{level:_.MODERATE,why:k}:{level:_.LOW,why:k}}return i}function Xe(t){let e=t.settings,r=et(
t)?F(t).map(i=>Rt(e,i)):[e],o=r.some(i=>K(i)),s=r.some(i=>!K(i)),a=String(e.diseaseOff||"").split(",");return Qe.filter(
i=>!a.includes(i.id)&&(i.grass==="all"||(i.grass==="cool"?o:s)))}function je(t,e,n,r=5,o=3){let s=qe(e),a=new Map((e&&e.
recent||[]).map(i=>[i.date,i]));return Xe(t).map(i=>{let c=[];for(let u=-o;u<=r;u++){let l=w(n,u);c.push({date:l,...Ve(i.
id,l,s,a,t.settings)})}return{disease:i,days:c}})}var se=30,Jt=2;function ae(t,e,n,r=[]){let o=[];for(let{disease:s,days:a}of je(
t,e,n,3,se-4)){let i=a.findIndex(p=>p.date>=n&&p.level===_.HIGH);if(i<0)continue;let c=i;for(let p=i-1;p>=0&&c-p<=Jt+1;p--)
a[p].level===_.HIGH&&(c=p);let u=a[i],l=`disease-${s.id}-`,d=w(a[c].date,-Jt-1),f=[...(t.marks||[]).map(p=>p.key),...r].
find(p=>p.startsWith(l)&&p.slice(l.length)>=d)||l+u.date,h=u.date===n?"today":u.date===w(n,1)?"tomorrow":`from ${z.pretty(
u.date)}`;o.push({key:f,title:`${s.name} risk high ${h}`,why:u.why,todo:s.todo[0]})}return o}var lt={couch:{grass:"Couch",
minMm:20,maxMm:30,defaultMm:25,maxRate:4.5},buffalo:{grass:"Buffalo",minMm:35,maxMm:50,defaultMm:40,maxRate:4},zoysia:{grass:"\
Zoysia",minMm:25,maxMm:40,defaultMm:30,maxRate:3},kikuyu:{grass:"Kikuyu",minMm:30,maxMm:40,defaultMm:35,maxRate:6},rye:{
grass:"Ryegrass",minMm:40,maxMm:50,defaultMm:45,maxRate:4},kbg:{grass:"Kentucky blue",minMm:45,maxMm:65,defaultMm:50,maxRate:3.5},
fescue:{grass:"Tall fescue",minMm:50,maxMm:75,defaultMm:60,maxRate:4.5},bent:{grass:"Bentgrass",minMm:10,maxMm:20,defaultMm:15,
maxRate:3}};function ie(t){let e=Et(t.modelPreset).id;if(e.startsWith("couch_"))return lt.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[e];return n?lt[n]:K(t)?lt.rye:
lt.couch}function le(t,e){let n=et(t),r=n?Rt(t.settings,e):t.settings;return n&&e.mowHeightMm>0?e.mowHeightMm:(!n||!e.modelPreset)&&
t.settings.mowHeightMm>0?t.settings.mowHeightMm:ie(r).defaultMm}function ce(t,e,n){let r=t.forSettings(e.settings),o=e.settings,s=ie(o),a=e.primo.map(D=>D.date).sort(),i=r.today,c=(D,R)=>{
let L=null;for(let Y of a)Y<=D&&(L=Y);let G=L?r.gddBetween(L,w(D,-1)):null,q=new Set(a),st=[];for(let Y=0,at=D;Y<R;Y++,at=
w(at,1)){q.has(at)&&(G=0);let xt=r.day(at);G!=null&&(G+=xt.gdd);let Ne=G==null?1:1-.5*Xt(G,o.reapplyGdd);st.push([xt,s.maxRate*
((X(xt)??0)/100)*Ne])}return st},u=c(i,7),l=u.reduce((D,R)=>D+R[1],0)/u.length,d=l<.4?null:n*.5/l,f=r.cool?30:35,h=u.map(
D=>X(D[0])).filter(D=>D!=null),p=u.filter(([D])=>D.src!==T.NORMAL&&(D.tMax??0)>=f).length>=2?"HEAT":u.some(([D])=>D.src!==
T.NORMAL&&(D.tMin??99)<=0)?"FROST":h.length&&h.reduce((D,R)=>D+R,0)/h.length<20?"COLD":"NONE",k=p==="NONE"?null:Math.round(
n*1.2),M=ut(e.mows),g={profile:s,targetMm:n,last:M,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,intervalDays:d,stress:p,
raiseToMm:k};if(!M||!r.hasWeather)return g;let m=M.heightMm,b=m*1.5,x=w(M.date,1),y=Math.max(0,mt(x,i)+1)+60,E=0,$=m,S=null,
P=null;for(let[D,R]of c(x,y))if(E+=R,D.date<=i&&($=m+E),S==null&&m+E>=b&&(S=D.date,P=D.src),S!=null&&D.date>i)break;return{
...g,heightNowMm:$,mowAtMm:b,next:S,nextSrc:P}}var ue="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",pt=t=>Number(t).toFixed(4);function de(t){
let e=t.daily;if(!e)return[];let n=(r,o)=>e[r]?e[r][o]??null:void 0;return e.time.map((r,o)=>{let s={date:r,tMax:e.temperature_2m_max[o],
tMin:e.temperature_2m_min[o],rain:e.precipitation_sum[o],et0:e.et0_fao_evapotranspiration[o]};return e.weather_code?Object.
assign(s,{code:n("weather_code",o),rainProb:n("precipitation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("\
wind_gusts_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}):e.wind_speed_10m_max&&Object.assign(s,{wind:n("wind_\
speed_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}),s})}var tn="weather_code,precipitation_probability_max,wi\
nd_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function he(t){let e=await fetch(t);if(!e.ok)throw new Error(
`Weather service error ${e.status}`);return e.json()}async function fe(t,e){let n=await he(`https://api.open-meteo.com/v\
1/forecast?latitude=${pt(t)}&longitude=${pt(e)}&daily=${ue},${tn}&hourly=soil_temperature_6cm,temperature_2m,relative_hu\
midity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_\
2m&past_days=92&forecast_days=16&timezone=auto`),r=de(n),o=new Map,s=[],a=n.hourly||{time:[]},c=(n.current&&n.current.time?
n.current.time:gt(n.timezone)).slice(0,10),u=w(c,-se),l=w(c,15);a.time.forEach((d,f)=>{let h=a.soil_temperature_6cm[f];if(h!=
null){let k=d.slice(0,10);o.has(k)||o.set(k,[]),o.get(k).push(h)}let p=d.slice(0,10);p>=u&&p<=l&&s.push({time:d,temp:a.temperature_2m[f],
rh:a.relative_humidity_2m[f],wind:a.wind_speed_10m[f],gust:a.wind_gusts_10m[f],rainProb:a.precipitation_probability[f],rain:a.
precipitation[f]})});for(let d of r){let f=o.get(d.date);f&&f.length>=12&&(d.soil=f.reduce((h,p)=>h+p,0)/f.length)}return{
days:r,currentTemp:n.current?n.current.temperature_2m:null,hours:s,timezone:n.timezone,today:c}}var en="wind_speed_10m_m\
ax,wind_direction_10m_dominant";async function pe(t,e,n,r){let o=await he(`https://archive-api.open-meteo.com/v1/archive?latitude=${pt(t)}&longitude=${pt(
e)}&start_date=${n}&end_date=${r}&daily=${ue},${en}&wind_speed_unit=kmh&timezone=auto`);return de(o).filter(s=>s.tMax!=null&&
s.tMin!=null)}var Zt={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},nt=t=>Zt[t.kind]||Zt.FERT,nn=t=>t.endDate||t.date;var on=t=>t<0?9:3,rn=t=>t.nSeasonStartMonth>=1&&t.nSeasonStartMonth<=12?t.nSeasonStartMonth:on(t.latitude);var sn=t=>Math.round(t*1e3)/1e3;function an(t,e){let n=_t(e||"");return!(n>0)||!(t>0)?null:sn(t/(n/100)*10)}var Lt=(t,e)=>t===e||t===v||e===v;function ln(t,e,n=t.date){if(t.kind==="PGR")return null;if(t.loggedId){let a=e.find(i=>i.
id===t.loggedId);if(a)return a}let r=nt(t).categories,o=null,s=99;for(let a of e){if(!r.includes(tt(a.category).name)||!Lt(
a.zoneId??0,t.zoneId??0))continue;let i=Math.abs(mt(n,a.date));i<=14&&i<s&&(o=a,s=i)}return o}function cn(t,e){if(!e.soil||
e.kind!=="PRE_EM")return{date:e.date,basis:null};let n=e.soil==="spring",r=t.range(w(e.date,-60),w(e.date,75)).filter(i=>i.
soil!=null&&i.src!==T.NORMAL);if(r.length<5)return{date:e.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let o=i=>{let c=r.slice(Math.max(0,i-4),i+1);return c.reduce((u,l)=>u+l.soil,0)/c.length};for(let i=4;i<
r.length;i++)if(n?o(i)>=13:o(i)<=21){let c=r[i].date,u=c>t.today;return{date:c,basis:`${n?u?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":u?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${z.pretty(c)}`}}let s=r[r.
length-1],a=Math.round(o(r.length-1));return{date:s.date>=e.date?w(s.date,1):e.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${a}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${a}\xB0C)`}}function me(t,e,n=14,r=14){let o=t.today,
s=[],a=u=>!yt(e,u.zoneId??0),i=e.inputs.filter(a),c=e.primo.filter(a);for(let u of e.plan||[]){let l=cn(t,u);if(!(l.date<
w(o,-r)||l.date>w(o,n))){if(u.kind==="PGR"){if(c.some(d=>Lt(d.zoneId??0,u.zoneId??0)&&d.date>=u.date&&d.date<=nn(u)))continue}else if(ln(

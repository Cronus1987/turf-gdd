// Turf Pilot send-reminders, PART 2 of 3. Paste parts 1, 2 and 3 one after another.
let e=j(t.category).name;return e==="FERT_GRANULAR"||e==="FERT_LIQUID"}var Z={OK:"OK",LOW:"LOW",OUT:"OUT"},Ht={OUT:0,LOW:1,OK:2};function Kt(t,e,n){let r=t.stockDate||"";return e>r||e===r&&Math.
floor(Number(n)/1e3)>(t.stockAt||0)}var dt=t=>t.packUnit||"kg";function _t(t,e,n){let r=Dt(n,t.zoneId??v),o=Rt(t.rate,t.
rateUnit,r);return o==null||Xt(t.rateUnit)!==dt(e)?null:o*r/100}function jt(t,e){return dt(e)!=="L"?null:t.rateMlPer100m2*
t.areaM2/100/1e3}var Tt=(t,e)=>!!t.settings.pgrProductId&&String(t.settings.pgrProductId)===String(e.id),Bt=t=>t.reduce(
(e,n)=>!e||n.date>e.date||n.date===e.date&&n.id>e.id?n:e,null);function te(t,e){if(Tt(e,t)){let o=Bt(e.primo),s=o?jt(o,t):
null;if(s>0)return s;let a=e.settings.defaultRateMl;return a>0&&dt(t)==="L"?a*z(e)/100/1e3:null}if(t.rate>0&&Xt(t.rateUnit)===
dt(t)){let o=Rt(t.rate,t.rateUnit,z(e));if(o!=null)return o*z(e)/100}let n=Bt(e.inputs.filter(o=>String(o.productId)===String(
t.id))),r=n?_t(n,t,e):null;return r>0?r:null}function St(t,e){if(!t||!t.stockTracked)return null;let n=0,r=0;for(let c of e.
inputs)if(String(c.productId)===String(t.id)&&Kt(t,c.date,c.id)){let u=_t(c,t,e);u==null?r++:n+=u}if(Tt(e,t)){for(let c of e.
primo)if(Kt(t,c.date,c.id)){let u=jt(c,t);u==null?r++:n+=u}}let o=(t.stockQty||0)-n,s=!(t.lowStockAt>0),a=s?te(t,e)||0:t.
lowStockAt,i=o<=1e-9?Z.OUT:o<a?Z.LOW:Z.OK;return{left:o,used:n,unknown:r,warnAt:a,autoWarn:s,status:i}}function ee(t){return t.
products.map(e=>[e,St(e,t)]).filter(e=>e[1]).sort((e,n)=>Ht[e[1].status]-Ht[n[1].status]||e[0].name.toLowerCase().localeCompare(
n[0].name.toLowerCase()))}function Nt(t,e){return`stock-${t.id}-${e.status.toLowerCase()}-${t.stockDate||""}-${(t.stockQty||
0).toFixed(3)}`}function Ct(t,e){let n=[];for(let o of e){let s=t.products.find(c=>String(c.id)===String(o.productId));if(!s||n.some(c=>c.
product.id===s.id))continue;let a=St(s,t);if(!a)continue;let i=_t(o,s,t);i!=null&&a.left<i-1e-9&&n.push({product:s,left:Math.
max(0,a.left),need:i})}let r=t.products.find(o=>Tt(t,o));if(r&&!n.some(o=>o.product.id===r.id)){let o=St(r,t),s=te(r,t);
o&&s!=null&&o.left<s-1e-9&&n.push({product:r,left:Math.max(0,o.left),need:s})}return n}var $={GREEN:{id:"GREEN",label:"G\
ood",rank:0,color:"#2E7D32"},AMBER:{id:"AMBER",label:"Marginal",rank:1,color:"#F9A825"},RED:{id:"RED",label:"Poor",rank:2,
color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}};function Ke(t,e){let n=t*Math.atan(.151977*Math.
sqrt(e+8.313659))+Math.atan(t+e)-Math.atan(e-1.676331)+.00391838*e**1.5*Math.atan(.023101*e)-4.686035;return t-n}function Be(t,e,n){
let r=[],o=$.GREEN,s=(l,d)=>{r.push(d),l.rank>o.rank&&(o=l)},a=t.temp!=null&&t.rh!=null?Ke(t.temp,t.rh):null,i=n.maxWindKmh;
if(t.wind!=null){let l=t.wind;l>i?s($.RED,`Wind ${Math.trunc(l)} km/h: drift risk`):l>i*.75?s($.AMBER,`Breezy (${Math.trunc(
l)} km/h)`):l<3&&s($.AMBER,"Near calm: possible inversion, spray can hang and drift")}t.gust!=null&&(t.gust>i*1.6?s($.RED,
`Gusts to ${Math.trunc(t.gust)} km/h`):t.gust>i*1.3&&s($.AMBER,`Gusty (to ${Math.trunc(t.gust)} km/h)`)),a!=null&&(a>10?
s($.RED,`Delta T ${a.toFixed(1)}: droplets evaporate fast`):a>8?s($.AMBER,`Delta T ${a.toFixed(1)}: getting dry, use coa\
rser droplets`):a<2&&(t.wind??99)<6&&s($.AMBER,`Delta T ${a.toFixed(1)} and still air: inversion likely`));let c=t.rain||
0,u=t.rainProb||0;return c>=.5||u>=60?s($.RED,`Rain likely (${Math.trunc(u)}%)`):u>=30&&s($.AMBER,`Chance of rain ${Math.
trunc(u)}%`),e.some(l=>(l.rain||0)>=1||(l.rainProb||0)>=50)&&s($.AMBER,"Rain possible within 3 h after: may wash off"),t.
temp!=null&&(t.temp>=35?s($.RED,`${Math.trunc(t.temp)}\xB0C: too hot for liquids`):t.temp>=30&&s($.AMBER,`${Math.trunc(t.
temp)}\xB0C: burn risk with liquid fertiliser`)),t.wind==null&&a==null&&t.rainProb==null&&(o=$.NONE),{hour:t,time:t.time,
deltaT:a,light:o,reasons:r}}function ne(t,e,n=7,r){let o=t&&t.hourly||[];if(!o.length)return[];let s=[...o].sort((u,l)=>u.
time.localeCompare(l.time)),a=new Map(s.map((u,l)=>[u.time,l])),i=[],c=r.slice(0,10);for(let u=0;u<n;u++){let l=w(c,u);for(let d of[
!0,!1]){let f=d?e.amStartMin:e.pmStartMin,h=d?e.amEndMin:e.pmEndMin;if(h<=f)continue;let m=[];for(let y=Math.floor(f/60);y<=
Math.floor((h-1)/60);y++){let R=`${l}T${String(y).padStart(2,"0")}:00`,S=a.get(R);S!=null&&m.push(Be(s[S],s.slice(Math.min(
S+1,s.length),Math.min(S+4,s.length)),e))}let M=m.filter(y=>y.light!==$.NONE),x=M.length?M.reduce((y,R)=>R.light.rank>y.
rank?R.light:y,$.GREEN):$.NONE,p=`${w(l,Math.floor(h/1440))}T${String(Math.floor(h/60)%24).padStart(2,"0")}:${String(h%60).
padStart(2,"0")}`,g=[...new Set(M.flatMap(y=>y.reasons))],D=m.map(y=>y.hour.wind).filter(y=>y!=null),k=m.map(y=>y.hour.gust).
filter(y=>y!=null);i.push({date:l,morning:d,startMin:f,endMin:h,light:x,hours:m,reasons:g,passed:p<r,maxWind:D.length?Math.
max(...D):null,maxGust:k.length?Math.max(...k):null,label:`${Ft(f)}\u2013${Ft(h)}`})}}return i}var oe=t=>t.find(e=>!e.passed&&
e.light===$.GREEN)||null,O={PGR:{id:"PGR",label:"PGR",frost:!0,key:"pgrHeatC"},HERBICIDE:{id:"HERBICIDE",label:"herbicid\
e",frost:!0,key:"herbHeatC"},LIQUID:{id:"LIQUID",label:"liquid fertiliser",frost:!0,key:"liquidHeatC"},GRANULAR:{id:"GRA\
NULAR",label:"granular fertiliser",frost:!1,key:"granularHeatC"}},Wt=[O.PGR,O.HERBICIDE,O.LIQUID,O.GRANULAR],G={AFTER_DAYS:2,
COOL_OFFSET:4,heatLimit:(t,e,n)=>(e[t.key]??I[t.key])-(n?4:0),rate(t,e,n,r,o){let s=Wt.filter(c=>e!=null&&e>=G.heatLimit(
c,r,o)),a=n!=null&&n<=(r.frostC??I.frostC),i=Wt.filter(c=>s.includes(c)||a&&c.frost);return i.length?{date:t,tMax:e,tMin:n,
heat:s.length>0,frost:a,holds:i}:null},forecast(t,e,n=14){if(!t.hasWeather)return[];let r=t.forSettings(e);if(!r.forecastEnd)
return[];let o=r.forecastEnd<w(r.today,n-1)?r.forecastEnd:w(r.today,n-1);return o<r.today?[]:r.range(r.today,o).filter(s=>s.
src!==T.NORMAL).map(s=>G.rate(s.date,s.tMax,s.tMin,e,r.cool)).filter(Boolean)},clash:(t,e,n)=>n.find(r=>r.holds.includes(
t)&&r.date>=e&&r.date<=w(e,G.AFTER_DAYS))||null,nextClear(t,e,n,r){if(!r)return null;for(let o=e;o<=r;o=w(o,1))if(!G.clash(
t,o,n))return o;return null},holdOf(t,e){let n=j(t).name;return n==="POST_EM"?O.HERBICIDE:n==="IRON"||n==="FERT_LIQUID"?
O.LIQUID:n==="FERT_GRANULAR"?e===X.LIQUID?O.LIQUID:O.GRANULAR:null},list(t){let e=t.map(n=>n.label);return e.length<=1?e.
join(""):e.slice(0,-1).join(", ")+" and "+e[e.length-1]},why(t){let e=[];return t.heat&&t.tMax!=null&&e.push(`${Math.round(
t.tMax)}\xB0C high`),t.frost&&t.tMin!=null&&e.push(`${Math.round(t.tMin)}\xB0C low (frost)`),e.join(", ")}},A={LOW:{id:"\
LOW",label:"Low",rank:0,color:"#2E7D32"},MODERATE:{id:"MODERATE",label:"Moderate",rank:1,color:"#F9A825"},HIGH:{id:"HIGH",
label:"High",rank:2,color:"#D32F2F"},NONE:{id:"NONE",label:"No data",rank:-1,color:"#9E9E9E"}},We=20,Je=[{id:"dollar",name:"\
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
ngicide labelled for brown patch (check the label)."]}];function Ze(t){let e=new Map;for(let r of t&&t.hourly||[]){if(r.
temp==null||r.rh==null)continue;let o=r.time.slice(0,10),s=e.get(o);s||e.set(o,s={n:0,t:0,rh:0,wet:0,hi:-99,lo:99}),s.n++,
s.t+=r.temp,s.rh+=r.rh,r.rh>=90&&s.wet++,s.hi=Math.max(s.hi,r.temp),s.lo=Math.min(s.lo,r.temp)}let n=new Map;for(let[r,o]of e)
o.n>=20&&n.set(r,{meanT:o.t/o.n,meanRh:o.rh/o.n,wetHrs:Math.round(o.wet*24/o.n),tMax:o.hi,tMin:o.lo});return n}function Qe(t,e){
let n=-11.4041+.0894*t+.1932*e;return 1/(1+Math.exp(-n))}var J=t=>Math.round(t);function qe(t,e,n,r,o){let s=n.get(e),a=r.
get(e)||{},i={level:A.NONE,why:"No hourly weather for this day"};if(t==="dollar"){let d=[0,1,2,3,4].map(p=>n.get(w(e,-p))).
filter(Boolean);if(!s||d.length<4)return i;let f=d.reduce((p,g)=>p+g.meanT,0)/d.length,h=d.reduce((p,g)=>p+g.meanRh,0)/d.
length,m=`5-day average ${f.toFixed(1)}\xB0C and ${J(h)}% humidity`;if(f<10)return{level:A.LOW,why:`${m}: too cold for d\
ollar spot`};if(f>35)return{level:A.LOW,why:`${m}: too hot for dollar spot`};let M=Qe(h,f)*100,x=o.dollarSpotPct>0?o.dollarSpotPct:
We;return{level:M>=x?A.HIGH:M>=x/2?A.MODERATE:A.LOW,pct:M,why:`${J(M)}% chance (${m})`}}if(!s)return i;let c=a.tMax??s.tMax,
u=a.tMin??s.tMin,l=s.wetHrs;if(t==="pythium"){let d=`High ${J(c)}\xB0C, low ${J(u)}\xB0C, ${l} h above 90% humidity`;return c>=
30&&u>=20&&l>=14?{level:A.HIGH,why:d}:c>=28&&u>=18&&l>=10?{level:A.MODERATE,why:d}:{level:A.LOW,why:d}}if(t==="brownpatc\
h"){let d=`Low ${J(u)}\xB0C, ${l} h above 90% humidity`;return u>=20&&l>=10?{level:A.HIGH,why:d}:u>=16&&l>=8?{level:A.MODERATE,
why:d}:{level:A.LOW,why:d}}if(t==="largepatch"){let d=[0,1,2].map(g=>(r.get(w(e,-g))||{}).soil).filter(g=>g!=null);if(!d.
length)return i;let f=d.reduce((g,D)=>g+D,0)/d.length,h=g=>{let D=n.get(g),k=r.get(g)||{};return D&&D.wetHrs>=10||(k.rain||
0)>=5},m=a.rain||0,M=`Soil ${f.toFixed(1)}\xB0C, ${l} h above 90% humidity${m>=1?`, ${J(m)} mm rain`:""}`;if(f<10||f>21)
return{level:A.LOW,why:`${M}: soil ${f<10?"too cold":"too warm"} for large patch`};let x=h(e),p=h(w(e,-1));return x&&p?{
level:A.HIGH,why:M}:x||p||l>=6?{level:A.MODERATE,why:M}:{level:A.LOW,why:M}}return i}function Ve(t){let e=t.settings,r=tt(
t)?P(t).map(i=>At(e,i)):[e],o=r.some(i=>H(i)),s=r.some(i=>!H(i)),a=String(e.diseaseOff||"").split(",");return Je.filter(
i=>!a.includes(i.id)&&(i.grass==="all"||(i.grass==="cool"?o:s)))}function Ye(t,e,n,r=5,o=3){let s=Ze(e),a=new Map((e&&e.
recent||[]).map(i=>[i.date,i]));return Ve(t).map(i=>{let c=[];for(let u=-o;u<=r;u++){let l=w(n,u);c.push({date:l,...qe(i.
id,l,s,a,t.settings)})}return{disease:i,days:c}})}function re(t,e,n){let r=[];for(let{disease:o,days:s}of Ye(t,e,n,3,7)){
let a=s.findIndex(l=>l.date>=n&&l.level===A.HIGH);if(a<0)continue;let i=a;for(;i>0&&s[i-1].level===A.HIGH;)i--;let c=s[a],
u=c.date===n?"today":c.date===w(n,1)?"tomorrow":`from ${U.pretty(c.date)}`;r.push({key:`disease-${o.id}-${s[i].date}`,title:`${o.
name} risk high ${u}`,why:c.why,todo:o.todo[0]})}return r}var at={couch:{grass:"Couch",minMm:20,maxMm:30,defaultMm:25,maxRate:4.5},
buffalo:{grass:"Buffalo",minMm:35,maxMm:50,defaultMm:40,maxRate:4},zoysia:{grass:"Zoysia",minMm:25,maxMm:40,defaultMm:30,
maxRate:3},kikuyu:{grass:"Kikuyu",minMm:30,maxMm:40,defaultMm:35,maxRate:6},rye:{grass:"Ryegrass",minMm:40,maxMm:50,defaultMm:45,
maxRate:4},kbg:{grass:"Kentucky blue",minMm:45,maxMm:65,defaultMm:50,maxRate:3.5},fescue:{grass:"Tall fescue",minMm:50,maxMm:75,
defaultMm:60,maxRate:4.5},bent:{grass:"Bentgrass",minMm:10,maxMm:20,defaultMm:15,maxRate:3}};function se(t){let e=$t(t.modelPreset).id;if(e.startsWith("couch_"))return at.couch;let n={buffalo_220:"buffalo",zoysia_220:"\
zoysia",kikuyu_220:"kikuyu",rye_200:"rye",kbg_200:"kbg",fescue_200:"fescue",bent_200:"bent"}[e];return n?at[n]:H(t)?at.rye:
at.couch}function ae(t,e){let n=tt(t),r=n?At(t.settings,e):t.settings;return n&&e.mowHeightMm>0?e.mowHeightMm:(!n||!e.modelPreset)&&
t.settings.mowHeightMm>0?t.settings.mowHeightMm:se(r).defaultMm}function ie(t,e,n){let r=t.forSettings(e.settings),o=e.settings,s=se(o),a=e.primo.map(b=>b.date).sort(),i=r.today,c=(b,_)=>{
let W=null;for(let q of a)q<=b&&(W=q);let F=W?r.gddBetween(W,w(b,-1)):null,Re=new Set(a),It=[];for(let q=0,rt=b;q<_;q++,
rt=w(rt,1)){Re.has(rt)&&(F=0);let Mt=r.day(rt);F!=null&&(F+=Mt.gdd);let _e=F==null?1:1-.5*Yt(F,o.reapplyGdd);It.push([Mt,
s.maxRate*((Y(Mt)??0)/100)*_e])}return It},u=c(i,7),l=u.reduce((b,_)=>b+_[1],0)/u.length,d=l<.4?null:n*.5/l,f=r.cool?30:
35,h=u.map(b=>Y(b[0])).filter(b=>b!=null),m=u.filter(([b])=>b.src!==T.NORMAL&&(b.tMax??0)>=f).length>=2?"HEAT":u.some(([
b])=>b.src!==T.NORMAL&&(b.tMin??99)<=0)?"FROST":h.length&&h.reduce((b,_)=>b+_,0)/h.length<20?"COLD":"NONE",M=m==="NONE"?
null:Math.round(n*1.2),x=lt(e.mows),p={profile:s,targetMm:n,last:x,heightNowMm:null,mowAtMm:null,next:null,nextSrc:null,
intervalDays:d,stress:m,raiseToMm:M};if(!x||!r.hasWeather)return p;let g=x.heightMm,D=g*1.5,k=w(x.date,1),y=Math.max(0,ft(
k,i)+1)+60,R=0,S=g,E=null,N=null;for(let[b,_]of c(k,y))if(R+=_,b.date<=i&&(S=g+R),E==null&&g+R>=D&&(E=b.date,N=b.src),E!=
null&&b.date>i)break;return{...p,heightNowMm:S,mowAtMm:D,next:E,nextSrc:N}}var le="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",ht=t=>Number(t).toFixed(4);function ce(t){
let e=t.daily;if(!e)return[];let n=(r,o)=>e[r]?e[r][o]??null:void 0;return e.time.map((r,o)=>{let s={date:r,tMax:e.temperature_2m_max[o],
tMin:e.temperature_2m_min[o],rain:e.precipitation_sum[o],et0:e.et0_fao_evapotranspiration[o]};return e.weather_code?Object.
assign(s,{code:n("weather_code",o),rainProb:n("precipitation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("\
wind_gusts_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}):e.wind_speed_10m_max&&Object.assign(s,{wind:n("wind_\
speed_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}),s})}var Xe="weather_code,precipitation_probability_max,wi\
nd_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function ue(t){let e=await fetch(t);if(!e.ok)throw new Error(
`Weather service error ${e.status}`);return e.json()}async function de(t,e){let n=await ue(`https://api.open-meteo.com/v\
1/forecast?latitude=${ht(t)}&longitude=${ht(e)}&daily=${le},${Xe}&hourly=soil_temperature_6cm,temperature_2m,relative_hu\
midity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_\
2m&past_days=92&forecast_days=16&timezone=auto`),r=ce(n),o=new Map,s=[],a=n.hourly||{time:[]},c=(n.current&&n.current.time?
n.current.time:mt(n.timezone)).slice(0,10),u=w(c,-7),l=w(c,15);a.time.forEach((d,f)=>{let h=a.soil_temperature_6cm[f];if(h!=
null){let M=d.slice(0,10);o.has(M)||o.set(M,[]),o.get(M).push(h)}let m=d.slice(0,10);m>=u&&m<=l&&s.push({time:d,temp:a.temperature_2m[f],
rh:a.relative_humidity_2m[f],wind:a.wind_speed_10m[f],gust:a.wind_gusts_10m[f],rainProb:a.precipitation_probability[f],rain:a.
precipitation[f]})});for(let d of r){let f=o.get(d.date);f&&f.length>=12&&(d.soil=f.reduce((h,m)=>h+m,0)/f.length)}return{
days:r,currentTemp:n.current?n.current.temperature_2m:null,hours:s,timezone:n.timezone,today:c}}var je="wind_speed_10m_m\
ax,wind_direction_10m_dominant";async function he(t,e,n,r){let o=await ue(`https://archive-api.open-meteo.com/v1/archive?latitude=${ht(t)}&longitude=${ht(
e)}&start_date=${n}&end_date=${r}&daily=${le},${je}&wind_speed_unit=kmh&timezone=auto`);return ce(o).filter(s=>s.tMax!=null&&
s.tMin!=null)}var Jt={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},et=t=>Jt[t.kind]||Jt.FERT,tn=t=>t.endDate||t.date;var en=t=>t<0?9:3,nn=t=>t.nSeasonStartMonth>=1&&t.nSeasonStartMonth<=12?t.nSeasonStartMonth:en(t.latitude);var on=t=>Math.round(t*1e3)/1e3;function rn(t,e){let n=Et(e||"");return!(n>0)||!(t>0)?null:on(t/(n/100)*10)}var vt=(t,e)=>t===e||t===v||e===v;function sn(t,e,n=t.date){if(t.kind==="PGR")return null;if(t.loggedId){let a=e.find(i=>i.
id===t.loggedId);if(a)return a}let r=et(t).categories,o=null,s=99;for(let a of e){if(!r.includes(j(a.category).name)||!vt(
a.zoneId??0,t.zoneId??0))continue;let i=Math.abs(ft(n,a.date));i<=14&&i<s&&(o=a,s=i)}return o}function an(t,e){if(!e.soil||
e.kind!=="PRE_EM")return{date:e.date,basis:null};let n=e.soil==="spring",r=t.range(w(e.date,-60),w(e.date,75)).filter(i=>i.
soil!=null&&i.src!==T.NORMAL);if(r.length<5)return{date:e.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let o=i=>{let c=r.slice(Math.max(0,i-4),i+1);return c.reduce((u,l)=>u+l.soil,0)/c.length};for(let i=4;i<
r.length;i++)if(n?o(i)>=13:o(i)<=21){let c=r[i].date,u=c>t.today;return{date:c,basis:`${n?u?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":u?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${U.pretty(c)}`}}let s=r[r.
length-1],a=Math.round(o(r.length-1));return{date:s.date>=e.date?w(s.date,1):e.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${a}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${a}\xB0C)`}}function fe(t,e,n=14,r=14){let o=t.today,

// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
 today":M.due===p?"due tomorrow":`due ${v.pretty(M.due)}`,E=M.nextClear?`wait until ${v.pretty(M.nextClear)}`:"hold off \
until the forecast clears";(M.day.heat?f:m).push(`${x}${M.what} is ${D}, so ${E}.`)}}if(o.mowReminderSmart){let p=be(a,g,
Me(e,l));p.last&&xe(p,r)&&u(`mow-smart-${p.last.id}${b(p.last.zoneId??0)}`,`${x}Time to mow`,`The grass is about ${Math.
round(p.heightNowMm)} mm. Mow back to ${_(p.raiseToMm??p.targetMm)} mm, taking off no more than a third.`)}else if(o.mowReminderDays>
0){let p=X(g.mows);if(p){let M=et(p.date,r);M>=o.mowReminderDays&&u(`mow-${p.id}${b(p.zoneId??0)}`,`${x}Time to mow`,`It\
's been ${M} days since you mowed at ${_(p.heightMm)} mm.`)}}}if(o.inputNotify)for(let l of Re(a,e))u(l.key,l.title,l.body);
if((o.weatherAlerts||f.length||m.length)&&a.hasWeather){let l=a.day(y(r,1));if(l.src!==T.NORMAL){let g=o.stressAlerts?o.
frostC??I.frostC:1,x=b=>b.map(w=>" "+w).join("");l.tMin!=null&&(o.weatherAlerts&&l.tMin<=g||m.length)&&u(`frost-${l.date}`,
"Frost likely tomorrow",`Forecast low of ${Math.trunc(l.tMin)}\xB0C. Keep foot and mower traffic off frosted turf until it \
thaws.${x(m)}`),l.tMax!=null&&(o.weatherAlerts&&l.tMax>=38||f.length)&&u(`heat-${l.date}`,"Heat stress day tomorrow",`Fo\
recast high of ${Math.trunc(l.tMax)}\xB0C. Check irrigation and avoid spraying in the heat of the day.${x(f)}`),o.weatherAlerts&&
l.rain!=null&&l.rain>=10&&d&&u(`rain-${l.date}`,"Heavy rain forecast tomorrow",`${Math.trunc(l.rain)} mm forecast. Your \
PGR reapplication is due within 3 days, so consider timing it around the rain.`)}}if(o.soilAlerts&&a.hasWeather){let l=a.
soilTiming(o.latitude);l&&l.active&&l.alertKey&&u(l.alertKey,l.title,l.body)}if(o.diseaseAlerts!==!1&&a.hasWeather)for(let l of we(
e,t,r))u(l.key,l.title,l.body);if(o.sprayAlerts&&(d||c)){let l=ue(ce(t,o,2,n));if(l){let g=d?"PGR":"your liquid applicat\
ion",x=l.date===r?"Today":"Tomorrow";u(`spray-${l.date}-${l.morning}`,`Good spray window: ${x} ${l.label}`,`Light wind (${l.
maxWind!=null?Math.trunc(l.maxWind):"?"} km/h) and no rain expected. A good time for ${g}.`)}}return i}var Pt="temperatu\
re_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",ct=e=>Number(e).toFixed(4);function Lt(e){let t=e.
daily;if(!t)return[];let n=(o,r)=>t[o]?t[o][r]??null:void 0;return t.time.map((o,r)=>{let a={date:o,tMax:t.temperature_2m_max[r],
tMin:t.temperature_2m_min[r],rain:t.precipitation_sum[r],et0:t.et0_fao_evapotranspiration[r]};return t.weather_code?Object.
assign(a,{code:n("weather_code",r),rainProb:n("precipitation_probability_max",r),wind:n("wind_speed_10m_max",r),gust:n("\
wind_gusts_10m_max",r),windDir:n("wind_direction_10m_dominant",r)}):t.wind_speed_10m_max&&Object.assign(a,{wind:n("wind_\
speed_10m_max",r),windDir:n("wind_direction_10m_dominant",r)}),a})}var $e="weather_code,precipitation_probability_max,wi\
nd_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function It(e){let t=await fetch(e);if(!t.ok)throw new Error(
`Weather service error ${t.status}`);return t.json()}async function Ut(e,t){let n=await It(`https://api.open-meteo.com/v\
1/forecast?latitude=${ct(e)}&longitude=${ct(t)}&daily=${Pt},${$e}&hourly=soil_temperature_6cm,temperature_2m,relative_hu\
midity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_\
2m&past_days=92&forecast_days=16&timezone=auto`),o=Lt(n),r=new Map,a=[],i=n.hourly||{time:[]},u=(n.current&&n.current.time?
n.current.time:ut(n.timezone)).slice(0,10),d=y(u,-7),c=y(u,15);i.time.forEach((f,m)=>{let h=i.soil_temperature_6cm[m];if(h!=
null){let g=f.slice(0,10);r.has(g)||r.set(g,[]),r.get(g).push(h)}let l=f.slice(0,10);l>=d&&l<=c&&a.push({time:f,temp:i.temperature_2m[m],
rh:i.relative_humidity_2m[m],wind:i.wind_speed_10m[m],gust:i.wind_gusts_10m[m],rainProb:i.precipitation_probability[m],rain:i.
precipitation[m]})});for(let f of o){let m=r.get(f.date);m&&m.length>=12&&(f.soil=m.reduce((h,l)=>h+l,0)/m.length)}return{
days:o,currentTemp:n.current?n.current.temperature_2m:null,hours:a,timezone:n.timezone,today:u}}var De="wind_speed_10m_m\
ax,wind_direction_10m_dominant";async function Ft(e,t,n,o){let r=await It(`https://archive-api.open-meteo.com/v1/archive?latitude=${ct(e)}&longitude=${ct(
t)}&start_date=${n}&end_date=${o}&daily=${Pt},${De}&wind_speed_unit=kmh&timezone=auto`);return Lt(r).filter(a=>a.tMax!=null&&
a.tMin!=null)}var Rt={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},Ht=e=>Rt[e.kind]||Rt.FERT,Ae=e=>e.endDate||e.date;var Kt=(e,t)=>e===t||e===j||t===j;function Se(e,t,n=e.date){if(e.kind==="PGR")return null;if(e.loggedId){let i=t.find(s=>s.
id===e.loggedId);if(i)return i}let o=Ht(e).categories,r=null,a=99;for(let i of t){if(!o.includes(dt(i.category).name)||!Kt(
i.zoneId??0,e.zoneId??0))continue;let s=Math.abs(et(n,i.date));s<=14&&s<a&&(r=i,a=s)}return r}function ke(e,t){if(!t.soil||
t.kind!=="PRE_EM")return{date:t.date,basis:null};let n=t.soil==="spring",o=e.range(y(t.date,-60),y(t.date,75)).filter(s=>s.
soil!=null&&s.src!==T.NORMAL);if(o.length<5)return{date:t.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let r=s=>{let u=o.slice(Math.max(0,s-4),s+1);return u.reduce((d,c)=>d+c.soil,0)/u.length};for(let s=4;s<
o.length;s++)if(n?r(s)>=13:r(s)<=21){let u=o[s].date,d=u>e.today;return{date:u,basis:`${n?d?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":d?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${v.pretty(u)}`}}let a=o[o.
length-1],i=Math.round(r(o.length-1));return{date:a.date>=t.date?y(a.date,1):t.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${i}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${i}\xB0C)`}}function Ee(e,t,n=14,o=14){let r=e.today,
a=[];for(let i of t.plan||[]){let s=ke(e,i);if(!(s.date<y(r,-o)||s.date>y(r,n))){if(i.kind==="PGR"){if(t.primo.some(u=>Kt(
u.zoneId??0,i.zoneId??0)&&u.date>=i.date&&u.date<=Ae(i)))continue}else if(Se(i,t.inputs,s.date))continue;a.push({item:i,
date:s.date,basis:s.basis})}}return a.sort((i,s)=>i.date.localeCompare(s.date))}function Re(e,t){let n=[],o=K(t);for(let r of Ee(e,t,3,0)){let a=r.item,i=Ht(a),s=o?`${Xt(t,a.zoneId??0)}: `:"",u=et(e.today,
r.date),d=u===0?"today":u===1?"tomorrow":`on ${v.pretty(r.date)}`,c;if(a.kind==="PGR")c=`Your PGR window opens ${d}. Log\
 your first application when you spray and the GDD model takes it from there.`;else{let f=a.rate>0?`${a.product||i.label}\
 at ${_(a.rate,3)} ${a.rateUnit}`:a.nKg>0?`${i.label.toLowerCase()} (${_(a.nKg,3)} kg N/100 m\xB2)`:i.label.toLowerCase();
c=`Planned ${d}: ${f}.${r.basis?` ${r.basis}.`:""} Tap Log it in Logs > Planner when it's done.`}n.push({key:`plan-${a.id}\
-${r.date}`,title:`${s}${i.label} ${a.kind==="PGR"?"opens":"planned"} ${d}`,body:c})}return n}var Bt=[{id:"sandy",label:"Sandy",awc:.08,note:"Drains fast and holds little, so it needs smaller, more frequent waterin\
gs."},{id:"loam",label:"Loam",awc:.15,note:"Holds a medium amount of water. The usual garden soil."},{id:"clay",label:"C\
lay",awc:.18,note:"Holds the most water. Water slowly or in two goes so it soaks in rather than running off."}],_e=e=>Bt.
find(t=>t.id===e)||Bt[1];var Te=2,Ce=60;function Ne(e,t){let n=F(e),o=_e(t&&t.soil),r=n?.8:.6,a=n?100:150,i=o.awc*a;return{cool:n,soil:o,kc:r,rootMm:a,
taw:i,raw:i*.5}}var xt=e=>e.rain!=null&&e.rain>=Te&&(e.src!==T.FORECAST||e.rainProb==null||e.rainProb>=Ce);function ve(e,t,n,o=14){
if(!e.hasWeather)return null;let r=Ne(t.settings,n),a=e.today,i=n&&n.waterDays||[],s=n&&n.sprinklerMmHr>0?n.sprinklerMmHr:
0,u=new Map;for(let l of t.water)u.set(l.date,(u.get(l.date)||0)+(l.mm||0));let d=l=>Math.max(0,Math.min(r.taw,l)),c=r.raw*
.5;for(let l=y(a,-28);l<a;l=y(l,1)){let g=e.day(l);c=d(c-(u.get(l)||0)+(g.et0||0)*r.kc-(xt(g)?g.rain:0))}let f=c,m=[],h=e.
forecastEnd&&e.forecastEnd<y(a,o-1)?e.forecastEnd:y(a,o-1);for(let l=a;l<=h;l=y(l,1)){let g=e.day(l);if(g.src===T.NORMAL)
break;let x=u.get(l)||0,b={date:l,mm:0,minutes:null,logged:x,held:null,rain:xt(g)?g.rain:0,rainProb:g.rainProb??null,depletion:c};
if(x>0)c=d(c-x);else if(c>=r.raw&&(!i.length||i.includes(V(l)))){let w=0,p=null;for(let M=0;M<=2;M++){let D=e.day(y(l,M));
D.src!==T.NORMAL&&xt(D)&&(w+=D.rain,p=p||D.date)}w>0&&c-w<r.raw?b.held={rain:w,date:p}:(b.mm=Math.max(1,Math.ceil(c-w)),
b.minutes=s?Math.round(b.mm/s*60):null,c=0)}c=d(c+(g.et0||0)*r.kc-b.rain),m.push(b)}return{...r,depletion:f,fullPct:r.taw>
0?Math.round((1-f/r.taw)*100):100,days:m,rate:s,allowed:i}}var Ge=e=>e>=90?`${Math.floor(e/60)} h ${e%60?`${e%60} min`:""}`.trim():`${e} min`;function Wt(e,t,n){let o=[],r=K(e);for(let a of H(e)){let i=bt(e,a),s=ve(t.forSettings(i.settings),i,a,3),u=s&&s.days[0];
!u||u.date!==n||!(u.mm>0)||o.push({key:`water-${n}${r?`-z${a.id}`:""}`,title:`${r?`${a.name}: w`:"W"}ater ${_(u.mm,0)} m\
m today`,body:`The soil has dried to the refill point and no useful rain is due.${u.minutes?` That's about ${Ge(u.minutes)}\
 at ${_(s.rate,1)} mm/h.`:""} Tap Done on Home once you've watered.`})}return o}var zt={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan"};function jt(e){let t=Ct();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...I,...n.data}:zt[n.kind]&&t[zt[n.
kind]].push(n.data));return t}var B=new TextEncoder;function ht(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let o of t)n+=String.fromCharCode(
o);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Jt(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let o=0;o<t.length;o++)n[o]=t.charCodeAt(o);return n}
var nt=(...e)=>{let t=e.reduce((r,a)=>r+a.length,0),n=new Uint8Array(t),o=0;for(let r of e)n.set(r,o),o+=r.length;return n};
async function ot(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function qt(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:ht(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function Oe(e,t,n){
let o=new URL(e).origin,r=ht(B.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=ht(B.encode(JSON.stringify({aud:o,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),i=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),s=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},i,B.encode(
`${r}.${a}`)));return`vapid t=${r}.${a}.${ht(s)}, k=${t.publicKey}`}async function Pe(e,t){let n=Jt(e.p256dh),o=Jt(e.auth),
r=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",r.publicKey)),i=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),s=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:i},r.privateKey,256)),u=await ot(o,s),d=(await ot(u,nt(B.encode("WebP\
ush: info\0"),n,a,new Uint8Array([1])))).slice(0,32),c=crypto.getRandomValues(new Uint8Array(16)),f=await ot(c,d),m=(await ot(
f,nt(B.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),h=(await ot(f,nt(B.encode("Content-Enc\
oding: nonce\0"),new Uint8Array([1])))).slice(0,12),l=await crypto.subtle.importKey("raw",m,"AES-GCM",!1,["encrypt"]),g=nt(
typeof t=="string"?B.encode(t):t,new Uint8Array([2])),x=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:h},
l,g)),b=new Uint8Array(21+a.length);return b.set(c,0),new DataView(b.buffer).setUint32(16,4096),b[20]=a.length,b.set(a,21),
nt(b,x)}async function Yt(e,t,n,o,r=86400){let a=await Pe({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),i=await fetch(
e.endpoint,{method:"POST",headers:{Authorization:await Oe(e.endpoint,n,o),TTL:String(r),"Content-Encoding":"aes128gcm","\
Content-Type":"application/octet-stream",Urgency:"normal"},body:a});try{await i.text()}catch{}return i.status}function J(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function Le(e){
let t=await Ut(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Ft(e.latitude,e.longitude,y(t.today,-3*365),y(t.today,-6))}catch{}return n}var Ie=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Ue(e){try{let t=new URL(e);return t.protocol==="https:"&&Ie.some(n=>n.test(t.hostname))}catch{
return!1}}function Fe(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function He(e,t){let{key:n}=e||{},o=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),r=Fe(t);if(typeof n!="string"||n.length<32)return J({error:"forbidden"},403);
if(!o||!r)return J({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:r,"Content-Type":"applic\
ation/json"};r.startsWith("sb_")||(a.Authorization=`Bearer ${r}`);let i=async(c,f={})=>{let m=await fetch(`${o}/rest/v1/\
rpc/${c}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...f})}),h=await m.text();if(!m.ok)throw new Error(`${c}: ${m.
status} ${h}`);return h?JSON.parse(h):null},s;try{s=await i("cron_vapid")}catch(c){if(/forbidden/.test(c.message))return J(
{error:"forbidden"},403);throw c}if(!s||!s.publicKey||!s.privateJwk){let c=await qt();s=await i("cron_vapid",{pub:c.publicKey,
priv:c.privateJwk})}let u=await i("cron_jobs")||[],d=[];for(let c of u){let f=c.subs||[];if(!f.length)continue;let m={...I,
...c.settings||{}},h=f.find($=>$.tz)?.tz||"Australia/Sydney",l=ut(h),g=c.requests||[],x=g.filter($=>$.kind==="test"),b=g.
filter($=>$.kind==="check"),w=c.last_daily!==l.slice(0,10)&&+l.slice(11,13)>=m.notifyHour,p=m.waterNotify!==!1,M=+l.slice(
11,13)===(m.waterHour??6),D=`water-chk-${l.slice(0,10)}`,E=[],C=null,P=null,q=async $=>{let R=0;for(let N of f){if(!Ue(N.
endpoint)){await i("cron_drop_sub",{ep:N.endpoint}),d.push("dropped non-push endpoint");continue}try{let A=await Yt(N,$,
s,N.origin||"mailto:turf-pilot@example.invalid");A===404||A===410?await i("cron_drop_sub",{ep:N.endpoint}):A>=200&&A<300?
R++:d.push(`push ${A}`)}catch(A){d.push(`push error ${A.message}`)}}return R};if(x.length&&await q({title:"Turf Pilot",body:"\
Notifications are working.",tag:`test-${Date.now()}`}),w||b.length||p&&M)try{let $=await i("cron_user_data",{uid:c.user_id}),
R=new Set($.notified||[]),N=w||b.length;if(!N&&R.has(D))continue;let A=jt($.records||[]);A.settings={...m,...A.settings};
let Y=await Le(A.settings),Z=ut(Y.timezone||h),L=Z.slice(0,10),U=p&&+l.slice(11,13)>=(m.waterHour??6),Q=U?Wt(A,new tt(Y,
A.settings,L),L):[];U&&E.push(D);let rt=[...N?Ot(A,Y,Z):[],...Q].filter(W=>!R.has(W.key));for(let W of rt)await q({title:W.
title,body:W.body,tag:W.key})>0&&E.push(W.key);w&&(P=l.slice(0,10)),d.push(`${c.user_id}: ${rt.length} reminder(s)`)}catch($){
C=String($.message||$),d.push(C)}(x.length||b.length||P||C||E.length)&&await i("cron_done",{uid:c.user_id,keys:E,daily:P,
req_ids:g.map($=>$.id),err:C})}return J({ok:!0,users:u.length,log:d})}Deno.serve(async e=>{if(e.method!=="POST")return J(
{error:"POST only"},405);let t={};try{t=await e.json()}catch{}try{return await He(t,e)}catch(n){return J({error:String(n.
message||n)},500)}});

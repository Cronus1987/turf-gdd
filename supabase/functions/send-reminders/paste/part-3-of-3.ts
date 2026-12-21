// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
m.date&&m.date<=r&&c(`input-${m.entry.id}${b(m.entry.zoneId??0)}`,`${x}${m.entry.product} is due again`,`Last applied ${O.
pretty(m.entry.date)} at ${R(m.entry.rate)} ${m.entry.rateUnit}. ${m.basis}.`);if(o.stressAlerts&&a.hasWeather){let m=y(
r,1);for(let M of v.clashes(a,g,v.forecast(a,g.settings))){if(M.day.date!==m||M.due>y(r,3))continue;let k=M.due===r?"due\
 today":M.due===m?"due tomorrow":`due ${O.pretty(M.due)}`,E=M.nextClear?`wait until ${O.pretty(M.nextClear)}`:"hold off \
until the forecast clears";(M.day.heat?f:p).push(`${x}${M.what} is ${k}, so ${E}.`)}}if(o.mowReminderSmart){let m=ve(a,g,
Oe(t,l));m.last&&Le(m,r)&&c(`mow-smart-${m.last.id}${b(m.last.zoneId??0)}`,`${x}Time to mow`,`The grass is about ${Math.
round(m.heightNowMm)} mm. Mow back to ${R(m.raiseToMm??m.targetMm)} mm, taking off no more than a third.`)}else if(o.mowReminderDays>
0){let m=tt(g.mows);if(m){let M=ot(m.date,r);M>=o.mowReminderDays&&c(`mow-${m.id}${b(m.zoneId??0)}`,`${x}Time to mow`,`I\
t's been ${M} days since you mowed at ${R(m.heightMm)} mm.`)}}}if(o.inputNotify)for(let[l,g]of be(t))g.status===et.OUT?c(
vt(l,g),`Out of ${l.name}`,`Your logs have used up the ${l.name} in the shed. Tap Bought more on the product once you've\
 restocked.`):g.status===et.LOW&&c(vt(l,g),`Running low: ${l.name}`,`${_t(Math.max(0,g.left),l.packUnit||"kg")} left in \
the shed, below your warning level of ${_t(g.warnAt,l.packUnit||"kg")}.`);if(o.inputNotify)for(let l of Ke(a,t))c(l.key,
l.title,l.body);if((o.weatherAlerts||f.length||p.length)&&a.hasWeather){let l=a.day(y(r,1));if(l.src!==_.NORMAL){let g=o.
stressAlerts?o.frostC??I.frostC:1,x=b=>b.map(w=>" "+w).join("");l.tMin!=null&&(o.weatherAlerts&&l.tMin<=g||p.length)&&c(
`frost-${l.date}`,"Frost likely tomorrow",`Forecast low of ${Math.trunc(l.tMin)}\xB0C. Keep foot and mower traffic off fros\
ted turf until it thaws.${x(p)}`),l.tMax!=null&&(o.weatherAlerts&&l.tMax>=38||f.length)&&c(`heat-${l.date}`,"Heat stress\
 day tomorrow",`Forecast high of ${Math.trunc(l.tMax)}\xB0C. Check irrigation and avoid spraying in the heat of the day.${x(
f)}`),o.weatherAlerts&&l.rain!=null&&l.rain>=10&&d&&c(`rain-${l.date}`,"Heavy rain forecast tomorrow",`${Math.trunc(l.rain)}\
 mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`)}}if(o.soilAlerts&&a.
hasWeather){let l=a.soilTiming(o.latitude);l&&l.active&&l.alertKey&&c(l.alertKey,l.title,l.body)}if(o.diseaseAlerts!==!1&&
a.hasWeather)for(let l of Ne(t,e,r))c(l.key,l.title,l.body);if(o.sprayAlerts&&(d||u)){let l=De(ke(e,o,2,n));if(l){let g=d?
"PGR":"your liquid application",x=l.date===r?"Today":"Tomorrow";c(`spray-${l.date}-${l.morning}`,`Good spray window: ${x}\
 ${l.label}`,`Light wind (${l.maxWind!=null?Math.trunc(l.maxWind):"?"} km/h) and no rain expected. A good time for ${g}.`)}}
return i}var qt="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",ht=t=>Number(t).toFixed(
4);function Qt(t){let e=t.daily;if(!e)return[];let n=(o,r)=>e[o]?e[o][r]??null:void 0;return e.time.map((o,r)=>{let a={date:o,
tMax:e.temperature_2m_max[r],tMin:e.temperature_2m_min[r],rain:e.precipitation_sum[r],et0:e.et0_fao_evapotranspiration[r]};
return e.weather_code?Object.assign(a,{code:n("weather_code",r),rainProb:n("precipitation_probability_max",r),wind:n("wi\
nd_speed_10m_max",r),gust:n("wind_gusts_10m_max",r),windDir:n("wind_direction_10m_dominant",r)}):e.wind_speed_10m_max&&Object.
assign(a,{wind:n("wind_speed_10m_max",r),windDir:n("wind_direction_10m_dominant",r)}),a})}var Pe="weather_code,precipita\
tion_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function Yt(t){let e=await fetch(
t);if(!e.ok)throw new Error(`Weather service error ${e.status}`);return e.json()}async function Zt(t,e){let n=await Yt(`\
https://api.open-meteo.com/v1/forecast?latitude=${ht(t)}&longitude=${ht(e)}&daily=${qt},${Pe}&hourly=soil_temperature_6c\
m,temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_u\
nit=kmh&current=temperature_2m&past_days=92&forecast_days=16&timezone=auto`),o=Qt(n),r=new Map,a=[],i=n.hourly||{time:[]},
c=(n.current&&n.current.time?n.current.time:ft(n.timezone)).slice(0,10),d=y(c,-7),u=y(c,15);i.time.forEach((f,p)=>{let h=i.
soil_temperature_6cm[p];if(h!=null){let g=f.slice(0,10);r.has(g)||r.set(g,[]),r.get(g).push(h)}let l=f.slice(0,10);l>=d&&
l<=u&&a.push({time:f,temp:i.temperature_2m[p],rh:i.relative_humidity_2m[p],wind:i.wind_speed_10m[p],gust:i.wind_gusts_10m[p],
rainProb:i.precipitation_probability[p],rain:i.precipitation[p]})});for(let f of o){let p=r.get(f.date);p&&p.length>=12&&
(f.soil=p.reduce((h,l)=>h+l,0)/p.length)}return{days:o,currentTemp:n.current?n.current.temperature_2m:null,hours:a,timezone:n.
timezone,today:c}}var Ge="wind_speed_10m_max,wind_direction_10m_dominant";async function Vt(t,e,n,o){let r=await Yt(`https://archive-api.open-meteo.com/v1/archive?latitude=${ht(t)}&longitude=${ht(
e)}&start_date=${n}&end_date=${o}&daily=${qt},${Ge}&wind_speed_unit=kmh&timezone=auto`);return Qt(r).filter(a=>a.tMax!=null&&
a.tMin!=null)}var Pt={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},Xt=t=>Pt[t.kind]||Pt.FERT,Ie=t=>t.endDate||t.date;var te=(t,e)=>t===e||t===F||e===F;function Ue(t,e,n=t.date){if(t.kind==="PGR")return null;if(t.loggedId){let i=e.find(s=>s.
id===t.loggedId);if(i)return i}let o=Xt(t).categories,r=null,a=99;for(let i of e){if(!o.includes(pt(i.category).name)||!te(
i.zoneId??0,t.zoneId??0))continue;let s=Math.abs(ot(n,i.date));s<=14&&s<a&&(r=i,a=s)}return r}function Fe(t,e){if(!e.soil||
e.kind!=="PRE_EM")return{date:e.date,basis:null};let n=e.soil==="spring",o=t.range(y(e.date,-60),y(e.date,75)).filter(s=>s.
soil!=null&&s.src!==_.NORMAL);if(o.length<5)return{date:e.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let r=s=>{let c=o.slice(Math.max(0,s-4),s+1);return c.reduce((d,u)=>d+u.soil,0)/c.length};for(let s=4;s<
o.length;s++)if(n?r(s)>=13:r(s)<=21){let c=o[s].date,d=c>t.today;return{date:c,basis:`${n?d?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":d?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${O.pretty(c)}`}}let a=o[o.
length-1],i=Math.round(r(o.length-1));return{date:a.date>=e.date?y(a.date,1):e.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${i}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${i}\xB0C)`}}function He(t,e,n=14,o=14){let r=t.today,
a=[];for(let i of e.plan||[]){let s=Fe(t,i);if(!(s.date<y(r,-o)||s.date>y(r,n))){if(i.kind==="PGR"){if(e.primo.some(c=>te(
c.zoneId??0,i.zoneId??0)&&c.date>=i.date&&c.date<=Ie(i)))continue}else if(Ue(i,e.inputs,s.date))continue;a.push({item:i,
date:s.date,basis:s.basis})}}return a.sort((i,s)=>i.date.localeCompare(s.date))}function Ke(t,e){let n=[],o=B(e);for(let r of He(t,e,3,0)){let a=r.item,i=Xt(a),s=o?`${de(e,a.zoneId??0)}: `:"",c=ot(t.today,
r.date),d=c===0?"today":c===1?"tomorrow":`on ${O.pretty(r.date)}`,u;if(a.kind==="PGR")u=`Your PGR window opens ${d}. Log\
 your first application when you spray and the GDD model takes it from there.`;else{let f=a.rate>0?`${a.product||i.label}\
 at ${R(a.rate,3)} ${a.rateUnit}`:a.nKg>0?`${i.label.toLowerCase()} (${R(a.nKg,3)} kg N/100 m\xB2)`:i.label.toLowerCase();
u=`Planned ${d}: ${f}.${r.basis?` ${r.basis}.`:""} Tap Log it in Logs > Planner when it's done.`}n.push({key:`plan-${a.id}\
-${r.date}`,title:`${s}${i.label} ${a.kind==="PGR"?"opens":"planned"} ${d}`,body:u})}return n}var ee=[{id:"sandy",label:"Sandy",awc:.08,note:"Drains fast and holds little, so it needs smaller, more frequent waterin\
gs."},{id:"loam",label:"Loam",awc:.15,note:"Holds a medium amount of water. The usual garden soil."},{id:"clay",label:"C\
lay",awc:.18,note:"Holds the most water. Water slowly or in two goes so it soaks in rather than running off."}],Be=t=>ee.
find(e=>e.id===t)||ee[1];var We=2,ze=60;function je(t,e){let n=H(t),o=Be(e&&e.soil),r=n?.8:.6,a=n?100:150,i=o.awc*a;return{cool:n,soil:o,kc:r,rootMm:a,
taw:i,raw:i*.5}}var St=t=>t.rain!=null&&t.rain>=We&&(t.src!==_.FORECAST||t.rainProb==null||t.rainProb>=ze);function Je(t,e,n,o=14){
if(!t.hasWeather)return null;let r=je(e.settings,n),a=t.today,i=n&&n.waterDays||[],s=n&&n.sprinklerMmHr>0?n.sprinklerMmHr:
0,c=new Map;for(let l of e.water)c.set(l.date,(c.get(l.date)||0)+(l.mm||0));let d=l=>Math.max(0,Math.min(r.taw,l)),u=r.raw*
.5;for(let l=y(a,-28);l<a;l=y(l,1)){let g=t.day(l);u=d(u-(c.get(l)||0)+(g.et0||0)*r.kc-(St(g)?g.rain:0))}let f=u,p=[],h=t.
forecastEnd&&t.forecastEnd<y(a,o-1)?t.forecastEnd:y(a,o-1);for(let l=a;l<=h;l=y(l,1)){let g=t.day(l);if(g.src===_.NORMAL)
break;let x=c.get(l)||0,b={date:l,mm:0,minutes:null,logged:x,held:null,rain:St(g)?g.rain:0,rainProb:g.rainProb??null,depletion:u};
if(x>0)u=d(u-x);else if(u>=r.raw&&(!i.length||i.includes(X(l)))){let w=0,m=null;for(let M=0;M<=2;M++){let k=t.day(y(l,M));
k.src!==_.NORMAL&&St(k)&&(w+=k.rain,m=m||k.date)}w>0&&u-w<r.raw?b.held={rain:w,date:m}:(b.mm=Math.max(1,Math.ceil(u-w)),
b.minutes=s?Math.round(b.mm/s*60):null,u=0)}u=d(u+(g.et0||0)*r.kc-b.rain),p.push(b)}return{...r,depletion:f,fullPct:r.taw>
0?Math.round((1-f/r.taw)*100):100,days:p,rate:s,allowed:i}}var qe=t=>t>=90?`${Math.floor(t/60)} h ${t%60?`${t%60} min`:""}`.trim():`${t} min`;function ne(t,e,n){let o=[],r=B(t);for(let a of K(t)){let i=kt(t,a),s=Je(e.forSettings(i.settings),i,a,3),c=s&&s.days[0];
!c||c.date!==n||!(c.mm>0)||o.push({key:`water-${n}${r?`-z${a.id}`:""}`,title:`${r?`${a.name}: w`:"W"}ater ${R(c.mm,0)} m\
m today`,body:`The soil has dried to the refill point and no useful rain is due.${c.minutes?` That's about ${qe(c.minutes)}\
 at ${R(s.rate,1)} mm/h.`:""} Tap Done on Home once you've watered.`})}return o}var oe={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan"};function re(t){let e=Ut();for(let n of t)n.deleted||(n.kind==="settings"?e.settings={...I,...n.data}:oe[n.kind]&&e[oe[n.
kind]].push(n.data));return e}var W=new TextEncoder;function mt(t){let e=t instanceof Uint8Array?t:new Uint8Array(t),n="";for(let o of e)n+=String.fromCharCode(
o);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function ae(t){for(t=t.replace(/-/g,"+").replace(
/_/g,"/");t.length%4;)t+="=";let e=atob(t),n=new Uint8Array(e.length);for(let o=0;o<e.length;o++)n[o]=e.charCodeAt(o);return n}
var rt=(...t)=>{let e=t.reduce((r,a)=>r+a.length,0),n=new Uint8Array(e),o=0;for(let r of t)n.set(r,o),o+=r.length;return n};
async function at(t,e){let n=await crypto.subtle.importKey("raw",t,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,e))}async function se(){let t=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),e=new Uint8Array(await crypto.subtle.exportKey("raw",t.publicKey)),n=await crypto.subtle.exportKey(
"jwk",t.privateKey);return{publicKey:mt(e),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function Qe(t,e,n){
let o=new URL(t).origin,r=mt(W.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=mt(W.encode(JSON.stringify({aud:o,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),i=await crypto.subtle.importKey("jwk",{...JSON.parse(e.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),s=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},i,W.encode(
`${r}.${a}`)));return`vapid t=${r}.${a}.${mt(s)}, k=${e.publicKey}`}async function Ye(t,e){let n=ae(t.p256dh),o=ae(t.auth),
r=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",r.publicKey)),i=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),s=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:i},r.privateKey,256)),c=await at(o,s),d=(await at(c,rt(W.encode("WebP\
ush: info\0"),n,a,new Uint8Array([1])))).slice(0,32),u=crypto.getRandomValues(new Uint8Array(16)),f=await at(u,d),p=(await at(
f,rt(W.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),h=(await at(f,rt(W.encode("Content-Enc\
oding: nonce\0"),new Uint8Array([1])))).slice(0,12),l=await crypto.subtle.importKey("raw",p,"AES-GCM",!1,["encrypt"]),g=rt(
typeof e=="string"?W.encode(e):e,new Uint8Array([2])),x=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:h},
l,g)),b=new Uint8Array(21+a.length);return b.set(u,0),new DataView(b.buffer).setUint32(16,4096),b[20]=a.length,b.set(a,21),
rt(b,x)}async function ie(t,e,n,o,r=86400){let a=await Ye({p256dh:t.p256dh,auth:t.auth},JSON.stringify(e)),i=await fetch(
t.endpoint,{method:"POST",headers:{Authorization:await Qe(t.endpoint,n,o),TTL:String(r),"Content-Encoding":"aes128gcm","\
Content-Type":"application/octet-stream",Urgency:"normal"},body:a});try{await i.text()}catch{}return i.status}function q(t,e=200){return new Response(JSON.stringify(t),{status:e,headers:{"Content-Type":"application/json"}})}async function Ze(t){
let e=await Zt(t.latitude,t.longitude),n={latitude:t.latitude,longitude:t.longitude,recent:e.days,hourly:e.hours,archive:[],
timezone:e.timezone};try{n.archive=await Vt(t.latitude,t.longitude,y(e.today,-3*365),y(e.today,-6))}catch{}return n}var Ve=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Xe(t){try{let e=new URL(t);return e.protocol==="https:"&&Ve.some(n=>n.test(e.hostname))}catch{
return!1}}function tn(t){try{let e=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(e.default)return e.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||t.headers.get("apikey")||""}async function en(t,e){let{key:n}=t||{},o=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),r=tn(e);if(typeof n!="string"||n.length<32)return q({error:"forbidden"},403);
if(!o||!r)return q({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:r,"Content-Type":"applic\
ation/json"};r.startsWith("sb_")||(a.Authorization=`Bearer ${r}`);let i=async(u,f={})=>{let p=await fetch(`${o}/rest/v1/\
rpc/${u}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...f})}),h=await p.text();if(!p.ok)throw new Error(`${u}: ${p.
status} ${h}`);return h?JSON.parse(h):null},s;try{s=await i("cron_vapid")}catch(u){if(/forbidden/.test(u.message))return q(
{error:"forbidden"},403);throw u}if(!s||!s.publicKey||!s.privateJwk){let u=await se();s=await i("cron_vapid",{pub:u.publicKey,
priv:u.privateJwk})}let c=await i("cron_jobs")||[],d=[];for(let u of c){let f=u.subs||[];if(!f.length)continue;let p={...I,
...u.settings||{}},h=f.find($=>$.tz)?.tz||"Australia/Sydney",l=ft(h),g=u.requests||[],x=g.filter($=>$.kind==="test"),b=g.
filter($=>$.kind==="check"),w=u.last_daily!==l.slice(0,10)&&+l.slice(11,13)>=p.notifyHour,m=p.waterNotify!==!1,M=+l.slice(
11,13)===(p.waterHour??6),k=`water-chk-${l.slice(0,10)}`,E=[],C=null,P=null,Q=async $=>{let T=0;for(let N of f){if(!Xe(N.
endpoint)){await i("cron_drop_sub",{ep:N.endpoint}),d.push("dropped non-push endpoint");continue}try{let D=await ie(N,$,
s,N.origin||"mailto:turf-pilot@example.invalid");D===404||D===410?await i("cron_drop_sub",{ep:N.endpoint}):D>=200&&D<300?
T++:d.push(`push ${D}`)}catch(D){d.push(`push error ${D.message}`)}}return T};if(x.length&&await Q({title:"Turf Pilot",body:"\
Notifications are working.",tag:`test-${Date.now()}`}),w||b.length||m&&M)try{let $=await i("cron_user_data",{uid:u.user_id}),
T=new Set($.notified||[]),N=w||b.length;if(!N&&T.has(k))continue;let D=re($.records||[]);D.settings={...p,...D.settings};
let Y=await Ze(D.settings),Z=ft(Y.timezone||h),G=Z.slice(0,10),U=m&&+l.slice(11,13)>=(p.waterHour??6),V=U?ne(D,new nt(Y,
D.settings,G),G):[];U&&E.push(k);let st=[...N?Jt(D,Y,Z):[],...V].filter(z=>!T.has(z.key));for(let z of st)await Q({title:z.
title,body:z.body,tag:z.key})>0&&E.push(z.key);w&&(P=l.slice(0,10)),d.push(`${u.user_id}: ${st.length} reminder(s)`)}catch($){
C=String($.message||$),d.push(C)}(x.length||b.length||P||C||E.length)&&await i("cron_done",{uid:u.user_id,keys:E,daily:P,
req_ids:g.map($=>$.id),err:C})}return q({ok:!0,users:c.length,log:d})}Deno.serve(async t=>{if(t.method!=="POST")return q(
{error:"POST only"},405);let e={};try{e=await t.json()}catch{}try{return await en(e,t)}catch(n){return q({error:String(n.
message||n)},500)}});

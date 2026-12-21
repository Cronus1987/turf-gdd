// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
a.hasWeather){let l=a.day(w(r,1));l.src!==v.NORMAL&&(l.tMin!=null&&l.tMin<=1&&c(`frost-${l.date}`,"Frost likely tomorrow",
`Forecast low of ${Math.trunc(l.tMin)}\xB0C. Keep foot and mower traffic off frosted turf until it thaws.`),l.tMax!=null&&
l.tMax>=38&&c(`heat-${l.date}`,"Heat stress day tomorrow",`Forecast high of ${Math.trunc(l.tMax)}\xB0C. Check irrigation an\
d avoid spraying in the heat of the day.`),l.rain!=null&&l.rain>=10&&h&&c(`rain-${l.date}`,"Heavy rain forecast tomorrow",
`${Math.trunc(l.rain)} mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`))}
if(o.soilAlerts&&a.hasWeather){let l=a.soilTiming(o.latitude);l&&l.active&&l.alertKey&&c(l.alertKey,l.title,l.body)}if(o.
diseaseAlerts!==!1&&a.hasWeather)for(let l of fe(e,t,r))c(l.key,l.title,l.body);if(o.sprayAlerts&&(h||u)){let l=ie(se(t,
o,2,n));if(l){let d=h?"PGR":"your liquid application",p=l.date===r?"Today":"Tomorrow";c(`spray-${l.date}-${l.morning}`,`\
Good spray window: ${p} ${l.label}`,`Light wind (${l.maxWind!=null?Math.trunc(l.maxWind):"?"} km/h) and no rain expected\
. A good time for ${d}.`)}}return i}var vt="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspi\
ration",it=e=>Number(e).toFixed(4);function Ct(e){let t=e.daily;if(!t)return[];let n=(o,r)=>t[o]?t[o][r]??null:void 0;return t.
time.map((o,r)=>{let a={date:o,tMax:t.temperature_2m_max[r],tMin:t.temperature_2m_min[r],rain:t.precipitation_sum[r],et0:t.
et0_fao_evapotranspiration[r]};return t.weather_code?Object.assign(a,{code:n("weather_code",r),rainProb:n("precipitation\
_probability_max",r),wind:n("wind_speed_10m_max",r),gust:n("wind_gusts_10m_max",r),windDir:n("wind_direction_10m_dominan\
t",r)}):t.wind_speed_10m_max&&Object.assign(a,{wind:n("wind_speed_10m_max",r),windDir:n("wind_direction_10m_dominant",r)}),
a})}var Me="weather_code,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";
async function Gt(e){let t=await fetch(e);if(!t.ok)throw new Error(`Weather service error ${t.status}`);return t.json()}
async function Pt(e,t){let n=await Gt(`https://api.open-meteo.com/v1/forecast?latitude=${it(e)}&longitude=${it(t)}&daily\
=${vt},${Me}&hourly=soil_temperature_6cm,temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation\
_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m&past_days=92&forecast_days=16&timezone=auto`),o=Ct(
n),r=new Map,a=[],i=n.hourly||{time:[]},c=(n.current&&n.current.time?n.current.time:lt(n.timezone)).slice(0,10),h=w(c,-7),
u=w(c,15);i.time.forEach((f,l)=>{let d=i.soil_temperature_6cm[l];if(d!=null){let y=f.slice(0,10);r.has(y)||r.set(y,[]),r.
get(y).push(d)}let p=f.slice(0,10);p>=h&&p<=u&&a.push({time:f,temp:i.temperature_2m[l],rh:i.relative_humidity_2m[l],wind:i.
wind_speed_10m[l],gust:i.wind_gusts_10m[l],rainProb:i.precipitation_probability[l],rain:i.precipitation[l]})});for(let f of o){
let l=r.get(f.date);l&&l.length>=12&&(f.soil=l.reduce((d,p)=>d+p,0)/l.length)}return{days:o,currentTemp:n.current?n.current.
temperature_2m:null,hours:a,timezone:n.timezone,today:c}}var be="wind_speed_10m_max,wind_direction_10m_dominant";async function Ot(e,t,n,o){let r=await Gt(`https://archive-api.open-meteo.com/v1/archive?latitude=${it(e)}&longitude=${it(
t)}&start_date=${n}&end_date=${o}&daily=${vt},${be}&wind_speed_unit=kmh&timezone=auto`);return Ct(r).filter(a=>a.tMax!=null&&
a.tMin!=null)}var kt={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},Lt=e=>kt[e.kind]||kt.FERT,xe=e=>e.endDate||e.date;var It=(e,t)=>e===t||e===B||t===B;function $e(e,t,n=e.date){if(e.kind==="PGR")return null;if(e.loggedId){let i=t.find(s=>s.
id===e.loggedId);if(i)return i}let o=Lt(e).categories,r=null,a=99;for(let i of t){if(!o.includes(yt(i.category).name)||!It(
i.zoneId??0,e.zoneId??0))continue;let s=Math.abs(Q(n,i.date));s<=14&&s<a&&(r=i,a=s)}return r}function De(e,t){if(!t.soil||
t.kind!=="PRE_EM")return{date:t.date,basis:null};let n=t.soil==="spring",o=e.range(w(t.date,-60),w(t.date,75)).filter(s=>s.
soil!=null&&s.src!==v.NORMAL);if(o.length<5)return{date:t.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let r=s=>{let c=o.slice(Math.max(0,s-4),s+1);return c.reduce((h,u)=>h+u.soil,0)/c.length};for(let s=4;s<
o.length;s++)if(n?r(s)>=13:r(s)<=21){let c=o[s].date,h=c>e.today;return{date:c,basis:`${n?h?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":h?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${C.pretty(c)}`}}let a=o[o.
length-1],i=Math.round(r(o.length-1));return{date:a.date>=t.date?w(a.date,1):t.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${i}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${i}\xB0C)`}}function Se(e,t,n=14,o=14){let r=e.today,
a=[];for(let i of t.plan||[]){let s=De(e,i);if(!(s.date<w(r,-o)||s.date>w(r,n))){if(i.kind==="PGR"){if(t.primo.some(c=>It(
c.zoneId??0,i.zoneId??0)&&c.date>=i.date&&c.date<=xe(i)))continue}else if($e(i,t.inputs,s.date))continue;a.push({item:i,
date:s.date,basis:s.basis})}}return a.sort((i,s)=>i.date.localeCompare(s.date))}function ke(e,t){let n=[],o=F(t);for(let r of Se(e,t,3,0)){let a=r.item,i=Lt(a),s=o?`${Vt(t,a.zoneId??0)}: `:"",c=Q(e.today,
r.date),h=c===0?"today":c===1?"tomorrow":`on ${C.pretty(r.date)}`,u;if(a.kind==="PGR")u=`Your PGR window opens ${h}. Log\
 your first application when you spray and the GDD model takes it from there.`;else{let f=a.rate>0?`${a.product||i.label}\
 at ${_(a.rate,3)} ${a.rateUnit}`:a.nKg>0?`${i.label.toLowerCase()} (${_(a.nKg,3)} kg N/100 m\xB2)`:i.label.toLowerCase();
u=`Planned ${h}: ${f}.${r.basis?` ${r.basis}.`:""} Tap Log it in Logs > Planner when it's done.`}n.push({key:`plan-${a.id}\
-${r.date}`,title:`${s}${i.label} ${a.kind==="PGR"?"opens":"planned"} ${h}`,body:u})}return n}var Ft=[{id:"sandy",label:"Sandy",awc:.08,note:"Drains fast and holds little, so it needs smaller, more frequent waterin\
gs."},{id:"loam",label:"Loam",awc:.15,note:"Holds a medium amount of water. The usual garden soil."},{id:"clay",label:"C\
lay",awc:.18,note:"Holds the most water. Water slowly or in two goes so it soaks in rather than running off."}],Ae=e=>Ft.
find(t=>t.id===e)||Ft[1];var Ee=2,Re=60;function _e(e,t){let n=L(e),o=Ae(t&&t.soil),r=n?.8:.6,a=n?100:150,i=o.awc*a;return{cool:n,soil:o,kc:r,rootMm:a,
taw:i,raw:i*.5}}var Mt=e=>e.rain!=null&&e.rain>=Ee&&(e.src!==v.FORECAST||e.rainProb==null||e.rainProb>=Re);function Te(e,t,n,o=14){
if(!e.hasWeather)return null;let r=_e(t.settings,n),a=e.today,i=n&&n.waterDays||[],s=n&&n.sprinklerMmHr>0?n.sprinklerMmHr:
0,c=new Map;for(let p of t.water)c.set(p.date,(c.get(p.date)||0)+(p.mm||0));let h=p=>Math.max(0,Math.min(r.taw,p)),u=r.raw*
.5;for(let p=w(a,-28);p<a;p=w(p,1)){let y=e.day(p);u=h(u-(c.get(p)||0)+(y.et0||0)*r.kc-(Mt(y)?y.rain:0))}let f=u,l=[],d=e.
forecastEnd&&e.forecastEnd<w(a,o-1)?e.forecastEnd:w(a,o-1);for(let p=a;p<=d;p=w(p,1)){let y=e.day(p);if(y.src===v.NORMAL)
break;let b=c.get(p)||0,m={date:p,mm:0,minutes:null,logged:b,held:null,rain:Mt(y)?y.rain:0,rainProb:y.rainProb??null,depletion:u};
if(b>0)u=h(u-b);else if(u>=r.raw&&(!i.length||i.includes(q(p)))){let g=0,$=null;for(let x=0;x<=2;x++){let D=e.day(w(p,x));
D.src!==v.NORMAL&&Mt(D)&&(g+=D.rain,$=$||D.date)}g>0&&u-g<r.raw?m.held={rain:g,date:$}:(m.mm=Math.max(1,Math.ceil(u-g)),
m.minutes=s?Math.round(m.mm/s*60):null,u=0)}u=h(u+(y.et0||0)*r.kc-m.rain),l.push(m)}return{...r,depletion:f,fullPct:r.taw>
0?Math.round((1-f/r.taw)*100):100,days:l,rate:s,allowed:i}}var Ne=e=>e>=90?`${Math.floor(e/60)} h ${e%60?`${e%60} min`:""}`.trim():`${e} min`;function Ut(e,t,n){let o=[],r=F(e);for(let a of I(e)){let i=wt(e,a),s=Te(t.forSettings(i.settings),i,a,3),c=s&&s.days[0];
!c||c.date!==n||!(c.mm>0)||o.push({key:`water-${n}${r?`-z${a.id}`:""}`,title:`${r?`${a.name}: w`:"W"}ater ${_(c.mm,0)} m\
m today`,body:`The soil has dried to the refill point and no useful rain is due.${c.minutes?` That's about ${Ne(c.minutes)}\
 at ${_(s.rate,1)} mm/h.`:""} Tap Done on Home once you've watered.`})}return o}var Kt={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan"};function Ht(e){let t=Et();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...X,...n.data}:Kt[n.kind]&&t[Kt[n.
kind]].push(n.data));return t}var U=new TextEncoder;function ct(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let o of t)n+=String.fromCharCode(
o);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function Bt(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let o=0;o<t.length;o++)n[o]=t.charCodeAt(o);return n}
var tt=(...e)=>{let t=e.reduce((r,a)=>r+a.length,0),n=new Uint8Array(t),o=0;for(let r of e)n.set(r,o),o+=r.length;return n};
async function et(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function Wt(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:ct(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function ve(e,t,n){
let o=new URL(e).origin,r=ct(U.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=ct(U.encode(JSON.stringify({aud:o,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),i=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),s=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},i,U.encode(
`${r}.${a}`)));return`vapid t=${r}.${a}.${ct(s)}, k=${t.publicKey}`}async function Ce(e,t){let n=Bt(e.p256dh),o=Bt(e.auth),
r=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",r.publicKey)),i=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),s=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:i},r.privateKey,256)),c=await et(o,s),h=(await et(c,tt(U.encode("WebP\
ush: info\0"),n,a,new Uint8Array([1])))).slice(0,32),u=crypto.getRandomValues(new Uint8Array(16)),f=await et(u,h),l=(await et(
f,tt(U.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),d=(await et(f,tt(U.encode("Content-Enc\
oding: nonce\0"),new Uint8Array([1])))).slice(0,12),p=await crypto.subtle.importKey("raw",l,"AES-GCM",!1,["encrypt"]),y=tt(
typeof t=="string"?U.encode(t):t,new Uint8Array([2])),b=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:d},
p,y)),m=new Uint8Array(21+a.length);return m.set(u,0),new DataView(m.buffer).setUint32(16,4096),m[20]=a.length,m.set(a,21),
tt(m,b)}async function zt(e,t,n,o,r=86400){let a=await Ce({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),i=await fetch(
e.endpoint,{method:"POST",headers:{Authorization:await ve(e.endpoint,n,o),TTL:String(r),"Content-Encoding":"aes128gcm","\
Content-Type":"application/octet-stream",Urgency:"normal"},body:a});try{await i.text()}catch{}return i.status}function W(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function Ge(e){
let t=await Pt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Ot(e.latitude,e.longitude,w(t.today,-3*365),w(t.today,-6))}catch{}return n}var Pe=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Oe(e){try{let t=new URL(e);return t.protocol==="https:"&&Pe.some(n=>n.test(t.hostname))}catch{
return!1}}function Le(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function Ie(e,t){let{key:n}=e||{},o=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),r=Le(t);if(typeof n!="string"||n.length<32)return W({error:"forbidden"},403);
if(!o||!r)return W({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:r,"Content-Type":"applic\
ation/json"};r.startsWith("sb_")||(a.Authorization=`Bearer ${r}`);let i=async(u,f={})=>{let l=await fetch(`${o}/rest/v1/\
rpc/${u}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...f})}),d=await l.text();if(!l.ok)throw new Error(`${u}: ${l.
status} ${d}`);return d?JSON.parse(d):null},s;try{s=await i("cron_vapid")}catch(u){if(/forbidden/.test(u.message))return W(
{error:"forbidden"},403);throw u}if(!s||!s.publicKey||!s.privateJwk){let u=await Wt();s=await i("cron_vapid",{pub:u.publicKey,
priv:u.privateJwk})}let c=await i("cron_jobs")||[],h=[];for(let u of c){let f=u.subs||[];if(!f.length)continue;let l={...X,
...u.settings||{}},d=f.find(M=>M.tz)?.tz||"Australia/Sydney",p=lt(d),y=u.requests||[],b=y.filter(M=>M.kind==="test"),m=y.
filter(M=>M.kind==="check"),g=u.last_daily!==p.slice(0,10)&&+p.slice(11,13)>=l.notifyHour,$=l.waterNotify!==!1,x=+p.slice(
11,13)===(l.waterHour??6),D=`water-chk-${p.slice(0,10)}`,E=[],T=null,G=null,z=async M=>{let R=0;for(let N of f){if(!Oe(N.
endpoint)){await i("cron_drop_sub",{ep:N.endpoint}),h.push("dropped non-push endpoint");continue}try{let S=await zt(N,M,
s,N.origin||"mailto:turf-pilot@example.invalid");S===404||S===410?await i("cron_drop_sub",{ep:N.endpoint}):S>=200&&S<300?
R++:h.push(`push ${S}`)}catch(S){h.push(`push error ${S.message}`)}}return R};if(b.length&&await z({title:"Turf Pilot",body:"\
Notifications are working.",tag:`test-${Date.now()}`}),g||m.length||$&&x)try{let M=await i("cron_user_data",{uid:u.user_id}),
R=new Set(M.notified||[]),N=g||m.length;if(!N&&R.has(D))continue;let S=Ht(M.records||[]);S.settings={...l,...S.settings};
let j=await Ge(S.settings),J=lt(j.timezone||d),P=J.slice(0,10),O=$&&+p.slice(11,13)>=(l.waterHour??6),Z=O?Ut(S,new Y(j,S.
settings,P),P):[];O&&E.push(D);let nt=[...N?Nt(S,j,J):[],...Z].filter(K=>!R.has(K.key));for(let K of nt)await z({title:K.
title,body:K.body,tag:K.key})>0&&E.push(K.key);g&&(G=p.slice(0,10)),h.push(`${u.user_id}: ${nt.length} reminder(s)`)}catch(M){
T=String(M.message||M),h.push(T)}(b.length||m.length||G||T||E.length)&&await i("cron_done",{uid:u.user_id,keys:E,daily:G,
req_ids:y.map(M=>M.id),err:T})}return W({ok:!0,users:c.length,log:h})}Deno.serve(async e=>{if(e.method!=="POST")return W(
{error:"POST only"},405);let t={};try{t=await e.json()}catch{}try{return await Ie(t,e)}catch(n){return W({error:String(n.
message||n)},500)}});

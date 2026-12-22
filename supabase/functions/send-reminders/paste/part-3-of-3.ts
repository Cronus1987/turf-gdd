// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
al used (${Math.trunc(p.gddSince)}/${Math.trunc(p.threshold)} GDD). Predicted reapply: ${k}.`),p.predicted&&p.predicted<=
y(r,3)&&(d=!0)}}let w=s.activeDues(g);if(w.some(p=>p.entry.form===Ut.LIQUID&&p.date&&p.date<=y(r,3))&&(l=!0),o.inputNotify)
for(let p of w)p.date&&p.date<=r&&c(`input-${p.entry.id}${b(p.entry.zoneId??0)}`,`${x}${p.entry.product} is due again`,`\
Last applied ${O.pretty(p.entry.date)} at ${R(p.entry.rate)} ${p.entry.rateUnit}. ${p.basis}.`);if(o.stressAlerts&&s.hasWeather){
let p=y(r,1);for(let M of v.clashes(s,g,v.forecast(s,g.settings))){if(M.day.date!==p||M.due>y(r,3))continue;let k=M.due===
r?"due today":M.due===p?"due tomorrow":`due ${O.pretty(M.due)}`,E=M.nextClear?`wait until ${O.pretty(M.nextClear)}`:"hol\
d off until the forecast clears";(M.day.heat?h:m).push(`${x}${M.what} is ${k}, so ${E}.`)}}if(o.mowReminderSmart){let p=Pe(
s,g,Ge(e,u));p.last&&Le(p,r)&&c(`mow-smart-${p.last.id}${b(p.last.zoneId??0)}`,`${x}Time to mow`,`The grass is about ${Math.
round(p.heightNowMm)} mm. Mow back to ${R(p.raiseToMm??p.targetMm)} mm, taking off no more than a third.`)}else if(o.mowReminderDays>
0){let p=tt(g.mows);if(p){let M=rt(p.date,r);M>=o.mowReminderDays&&c(`mow-${p.id}${b(p.zoneId??0)}`,`${x}Time to mow`,`I\
t's been ${M} days since you mowed at ${R(p.heightMm)} mm.`)}}}if(o.inputNotify)for(let[u,g]of $e(e))g.status===nt.OUT?c(
Gt(u,g),`Out of ${u.name}`,`Your logs have used up the ${u.name} in the shed. Tap Bought more on the product once you've\
 restocked.`):g.status===nt.LOW&&c(Gt(u,g),`Running low: ${u.name}`,`${Ct(Math.max(0,g.left),u.packUnit||"kg")} left in \
the shed, below your warning level of ${Ct(g.warnAt,u.packUnit||"kg")}.`);if(o.inputNotify)for(let u of je(s,e))c(u.key,
u.title,u.body);if((o.weatherAlerts||h.length||m.length)&&s.hasWeather){let u=s.day(y(r,1));if(u.src!==_.NORMAL){let g=o.
stressAlerts?o.frostC??U.frostC:1,x=b=>b.map(w=>" "+w).join("");u.tMin!=null&&(o.weatherAlerts&&u.tMin<=g||m.length)&&c(
`frost-${u.date}`,"Frost likely tomorrow",`Forecast low of ${Math.trunc(u.tMin)}\xB0C. Keep foot and mower traffic off fros\
ted turf until it thaws.${x(m)}`),u.tMax!=null&&(o.weatherAlerts&&u.tMax>=38||h.length)&&c(`heat-${u.date}`,"Heat stress\
 day tomorrow",`Forecast high of ${Math.trunc(u.tMax)}\xB0C. Check irrigation and avoid spraying in the heat of the day.${x(
h)}`),o.weatherAlerts&&u.rain!=null&&u.rain>=10&&d&&c(`rain-${u.date}`,"Heavy rain forecast tomorrow",`${Math.trunc(u.rain)}\
 mm forecast. Your PGR reapplication is due within 3 days, so consider timing it around the rain.`)}}if(o.soilAlerts&&s.
hasWeather){let u=s.soilTiming(o.latitude);u&&u.active&&u.alertKey&&c(u.alertKey,u.title,u.body)}if(o.diseaseAlerts!==!1&&
s.hasWeather)for(let u of Oe(e,t,r))c(u.key,u.title,u.body);if(o.sprayAlerts&&(d||l)){let u=Ae(De(t,o,2,n));if(u){let g=d?
"PGR":"your liquid application",x=u.date===r?"Today":"Tomorrow";c(`spray-${u.date}-${u.morning}`,`Good spray window: ${x}\
 ${u.label}`,`Light wind (${u.maxWind!=null?Math.trunc(u.maxWind):"?"} km/h) and no rain expected. A good time for ${g}.`)}}
return i}var qt="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",ft=e=>Number(e).toFixed(
4);function Qt(e){let t=e.daily;if(!t)return[];let n=(o,r)=>t[o]?t[o][r]??null:void 0;return t.time.map((o,r)=>{let s={date:o,
tMax:t.temperature_2m_max[r],tMin:t.temperature_2m_min[r],rain:t.precipitation_sum[r],et0:t.et0_fao_evapotranspiration[r]};
return t.weather_code?Object.assign(s,{code:n("weather_code",r),rainProb:n("precipitation_probability_max",r),wind:n("wi\
nd_speed_10m_max",r),gust:n("wind_gusts_10m_max",r),windDir:n("wind_direction_10m_dominant",r)}):t.wind_speed_10m_max&&Object.
assign(s,{wind:n("wind_speed_10m_max",r),windDir:n("wind_direction_10m_dominant",r)}),s})}var Ie="weather_code,precipita\
tion_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function Yt(e){let t=await fetch(
e);if(!t.ok)throw new Error(`Weather service error ${t.status}`);return t.json()}async function Vt(e,t){let n=await Yt(`\
https://api.open-meteo.com/v1/forecast?latitude=${ft(e)}&longitude=${ft(t)}&daily=${qt},${Ie}&hourly=soil_temperature_6c\
m,temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_u\
nit=kmh&current=temperature_2m&past_days=92&forecast_days=16&timezone=auto`),o=Qt(n),r=new Map,s=[],i=n.hourly||{time:[]},
c=(n.current&&n.current.time?n.current.time:pt(n.timezone)).slice(0,10),d=y(c,-7),l=y(c,15);i.time.forEach((h,m)=>{let f=i.
soil_temperature_6cm[m];if(f!=null){let g=h.slice(0,10);r.has(g)||r.set(g,[]),r.get(g).push(f)}let u=h.slice(0,10);u>=d&&
u<=l&&s.push({time:h,temp:i.temperature_2m[m],rh:i.relative_humidity_2m[m],wind:i.wind_speed_10m[m],gust:i.wind_gusts_10m[m],
rainProb:i.precipitation_probability[m],rain:i.precipitation[m]})});for(let h of o){let m=r.get(h.date);m&&m.length>=12&&
(h.soil=m.reduce((f,u)=>f+u,0)/m.length)}return{days:o,currentTemp:n.current?n.current.temperature_2m:null,hours:s,timezone:n.
timezone,today:c}}var Ue="wind_speed_10m_max,wind_direction_10m_dominant";async function Xt(e,t,n,o){let r=await Yt(`https://archive-api.open-meteo.com/v1/archive?latitude=${ft(e)}&longitude=${ft(
t)}&start_date=${n}&end_date=${o}&daily=${qt},${Ue}&wind_speed_unit=kmh&timezone=auto`);return Qt(r).filter(s=>s.tMax!=null&&
s.tMin!=null)}var Lt={PGR:{name:"PGR",label:"PGR window",short:"PGR",categories:[],icon:"flower-2"},FERT:{name:"FERT",label:"\
Fertiliser",short:"Fertiliser",categories:["FERT_GRANULAR","FERT_LIQUID"],icon:"wheat"},PRE_EM:{name:"PRE_EM",label:"Pre\
-emergent",short:"Pre-em",categories:["PRE_EM"],icon:"shield"},WETTING:{name:"WETTING",label:"Wetting agent",short:"Wett\
ing",categories:["WETTING"],icon:"droplet"}},te=e=>Lt[e.kind]||Lt.FERT,Fe=e=>e.endDate||e.date;var He=e=>e<0?9:3,Ke=e=>e.nSeasonStartMonth>=1&&e.nSeasonStartMonth<=12?e.nSeasonStartMonth:He(e.latitude);var ee=(e,t)=>e===t||e===H||t===H;function ze(e,t,n=e.date){if(e.kind==="PGR")return null;if(e.loggedId){let i=t.find(a=>a.
id===e.loggedId);if(i)return i}let o=te(e).categories,r=null,s=99;for(let i of t){if(!o.includes(mt(i.category).name)||!ee(
i.zoneId??0,e.zoneId??0))continue;let a=Math.abs(rt(n,i.date));a<=14&&a<s&&(r=i,s=a)}return r}function Be(e,t){if(!t.soil||
t.kind!=="PRE_EM")return{date:t.date,basis:null};let n=t.soil==="spring",o=e.range(y(t.date,-60),y(t.date,75)).filter(a=>a.
soil!=null&&a.src!==_.NORMAL);if(o.length<5)return{date:t.date,basis:n?"Follows soil temperature (13\xB0C)":"Follows soi\
l temperature (21\xB0C)"};let r=a=>{let c=o.slice(Math.max(0,a-4),a+1);return c.reduce((d,l)=>d+l.soil,0)/c.length};for(let a=4;a<
o.length;a++)if(n?r(a)>=13:r(a)<=21){let c=o[a].date,d=c>e.today;return{date:c,basis:`${n?d?"Soil forecast to reach 13\xB0C":
"Soil reached 13\xB0C":d?"Soil forecast to drop below 21\xB0C":"Soil dropped below 21\xB0C"} ${O.pretty(c)}`}}let s=o[o.
length-1],i=Math.round(r(o.length-1));return{date:s.date>=t.date?y(s.date,1):t.date,basis:n?`Waiting for soil to reach 1\
3\xB0C (now ${i}\xB0C)`:`Waiting for soil to drop below 21\xB0C (now ${i}\xB0C)`}}function We(e,t,n=14,o=14){let r=e.today,
s=[],i=d=>!gt(t,d.zoneId??0),a=t.inputs.filter(i),c=t.primo.filter(i);for(let d of t.plan||[]){let l=Be(e,d);if(!(l.date<
y(r,-o)||l.date>y(r,n))){if(d.kind==="PGR"){if(c.some(h=>ee(h.zoneId??0,d.zoneId??0)&&h.date>=d.date&&h.date<=Fe(d)))continue}else if(ze(
d,a,l.date))continue;s.push({item:d,date:l.date,basis:l.basis})}}return s.sort((d,l)=>d.date.localeCompare(l.date))}function je(e,t){let n=[],o=z(t);for(let r of We(e,t,3,0)){let s=r.item,i=te(s),a=o?`${he(t,s.zoneId??0)}: `:"",c=rt(e.today,
r.date),d=c===0?"today":c===1?"tomorrow":`on ${O.pretty(r.date)}`,l;if(s.kind==="PGR")l=`Your PGR window opens ${d}. Log\
 your first application when you spray and the GDD model takes it from there.`;else{let h=s.rate>0?`${s.product||i.label}\
 at ${R(s.rate,3)} ${s.rateUnit}`:s.nKg>0?`${i.label.toLowerCase()} (${R(s.nKg,3)} kg N/100 m\xB2)`:i.label.toLowerCase();
l=`Planned ${d}: ${h}.${r.basis?` ${r.basis}.`:""} Tap Log it in Logs > Planner when it's done.`}n.push({key:`plan-${s.id}\
-${r.date}`,title:`${a}${i.label} ${s.kind==="PGR"?"opens":"planned"} ${d}`,body:l})}return n}var ne=[{id:"sandy",label:"Sandy",awc:.08,note:"Drains fast and holds little, so it needs smaller, more frequent waterin\
gs."},{id:"loam",label:"Loam",awc:.15,note:"Holds a medium amount of water. The usual garden soil."},{id:"clay",label:"C\
lay",awc:.18,note:"Holds the most water. Water slowly or in two goes so it soaks in rather than running off."}],Je=e=>ne.
find(t=>t.id===e)||ne[1];var Ze=2,qe=60;function Qe(e,t){let n=K(e),o=Je(t&&t.soil),r=n?.8:.6,s=n?100:150,i=o.awc*s;return{cool:n,soil:o,kc:r,rootMm:s,
taw:i,raw:i*.5}}var At=e=>e.rain!=null&&e.rain>=Ze&&(e.src!==_.FORECAST||e.rainProb==null||e.rainProb>=qe);function Ye(e,t,n,o=14){
if(!e.hasWeather)return null;let r=Qe(t.settings,n),s=e.today,i=n&&n.waterDays||[],a=n&&n.sprinklerMmHr>0?n.sprinklerMmHr:
0,c=new Map;for(let u of t.water)c.set(u.date,(c.get(u.date)||0)+(u.mm||0));let d=u=>Math.max(0,Math.min(r.taw,u)),l=r.raw*
.5;for(let u=y(s,-28);u<s;u=y(u,1)){let g=e.day(u);l=d(l-(c.get(u)||0)+(g.et0||0)*r.kc-(At(g)?g.rain:0))}let h=l,m=[],f=e.
forecastEnd&&e.forecastEnd<y(s,o-1)?e.forecastEnd:y(s,o-1);for(let u=s;u<=f;u=y(u,1)){let g=e.day(u);if(g.src===_.NORMAL)
break;let x=c.get(u)||0,b={date:u,mm:0,minutes:null,logged:x,held:null,rain:At(g)?g.rain:0,rainProb:g.rainProb??null,depletion:l};
if(x>0)l=d(l-x);else if(l>=r.raw&&(!i.length||i.includes(X(u)))){let w=0,p=null;for(let M=0;M<=2;M++){let k=e.day(y(u,M));
k.src!==_.NORMAL&&At(k)&&(w+=k.rain,p=p||k.date)}w>0&&l-w<r.raw?b.held={rain:w,date:p}:(b.mm=Math.max(1,Math.ceil(l-w)),
b.minutes=a?Math.round(b.mm/a*60):null,l=0)}l=d(l+(g.et0||0)*r.kc-b.rain),m.push(b)}return{...r,depletion:h,fullPct:r.taw>
0?Math.round((1-h/r.taw)*100):100,days:m,rate:a,allowed:i}}var Ve=e=>e>=90?`${Math.floor(e/60)} h ${e%60?`${e%60} min`:""}`.trim():`${e} min`;function oe(e,t,n){let o=[],r=z(e);for(let s of P(e)){let i=st(e,s),a=Ye(t.forSettings(i.settings),i,s,3),c=a&&a.days[0];
!c||c.date!==n||!(c.mm>0)||o.push({key:`water-${n}${r?`-z${s.id}`:""}`,title:`${r?`${s.name}: w`:"W"}ater ${R(c.mm,0)} m\
m today`,body:`The soil has dried to the refill point and no useful rain is due.${c.minutes?` That's about ${Ve(c.minutes)}\
 at ${R(a.rate,1)} mm/h.`:""} Tap Done on Home once you've watered.`})}return o}var re={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water",plan:"plan"};function se(e){let t=Ft();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...U,...n.data}:re[n.kind]&&t[re[n.
kind]].push(n.data));return t}var B=new TextEncoder;function yt(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let o of t)n+=String.fromCharCode(
o);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function ae(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let o=0;o<t.length;o++)n[o]=t.charCodeAt(o);return n}
var at=(...e)=>{let t=e.reduce((r,s)=>r+s.length,0),n=new Uint8Array(t),o=0;for(let r of e)n.set(r,o),o+=r.length;return n};
async function it(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function ie(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:yt(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function Xe(e,t,n){
let o=new URL(e).origin,r=yt(B.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),s=yt(B.encode(JSON.stringify({aud:o,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),i=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),a=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},i,B.encode(
`${r}.${s}`)));return`vapid t=${r}.${s}.${yt(a)}, k=${t.publicKey}`}async function tn(e,t){let n=ae(e.p256dh),o=ae(e.auth),
r=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),s=new Uint8Array(await crypto.subtle.
exportKey("raw",r.publicKey)),i=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),a=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:i},r.privateKey,256)),c=await it(o,a),d=(await it(c,at(B.encode("WebP\
ush: info\0"),n,s,new Uint8Array([1])))).slice(0,32),l=crypto.getRandomValues(new Uint8Array(16)),h=await it(l,d),m=(await it(
h,at(B.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),f=(await it(h,at(B.encode("Content-Enc\
oding: nonce\0"),new Uint8Array([1])))).slice(0,12),u=await crypto.subtle.importKey("raw",m,"AES-GCM",!1,["encrypt"]),g=at(
typeof t=="string"?B.encode(t):t,new Uint8Array([2])),x=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:f},
u,g)),b=new Uint8Array(21+s.length);return b.set(l,0),new DataView(b.buffer).setUint32(16,4096),b[20]=s.length,b.set(s,21),
at(b,x)}async function le(e,t,n,o,r=86400){let s=await tn({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),i=await fetch(
e.endpoint,{method:"POST",headers:{Authorization:await Xe(e.endpoint,n,o),TTL:String(r),"Content-Encoding":"aes128gcm","\
Content-Type":"application/octet-stream",Urgency:"normal"},body:s});try{await i.text()}catch{}return i.status}function Z(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function en(e){
let t=await Vt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await Xt(e.latitude,e.longitude,y(t.today,-3*365),y(t.today,-6))}catch{}return n}var nn=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function on(e){try{let t=new URL(e);return t.protocol==="https:"&&nn.some(n=>n.test(t.hostname))}catch{
return!1}}function rn(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function sn(e,t){let{key:n}=e||{},o=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),r=rn(t);if(typeof n!="string"||n.length<32)return Z({error:"forbidden"},403);
if(!o||!r)return Z({error:"function is missing SUPABASE_URL or its API key"},500);let s={apikey:r,"Content-Type":"applic\
ation/json"};r.startsWith("sb_")||(s.Authorization=`Bearer ${r}`);let i=async(l,h={})=>{let m=await fetch(`${o}/rest/v1/\
rpc/${l}`,{method:"POST",headers:s,body:JSON.stringify({k:n,...h})}),f=await m.text();if(!m.ok)throw new Error(`${l}: ${m.
status} ${f}`);return f?JSON.parse(f):null},a;try{a=await i("cron_vapid")}catch(l){if(/forbidden/.test(l.message))return Z(
{error:"forbidden"},403);throw l}if(!a||!a.publicKey||!a.privateJwk){let l=await ie();a=await i("cron_vapid",{pub:l.publicKey,
priv:l.privateJwk})}let c=await i("cron_jobs")||[],d=[];for(let l of c){let h=l.subs||[];if(!h.length)continue;let m={...U,
...l.settings||{}},f=h.find($=>$.tz)?.tz||"Australia/Sydney",u=pt(f),g=l.requests||[],x=g.filter($=>$.kind==="test"),b=g.
filter($=>$.kind==="check"),w=l.last_daily!==u.slice(0,10)&&+u.slice(11,13)>=m.notifyHour,p=m.waterNotify!==!1,M=+u.slice(
11,13)===(m.waterHour??6),k=`water-chk-${u.slice(0,10)}`,E=[],C=null,L=null,q=async $=>{let T=0;for(let N of h){if(!on(N.
endpoint)){await i("cron_drop_sub",{ep:N.endpoint}),d.push("dropped non-push endpoint");continue}try{let S=await le(N,$,
a,N.origin||"mailto:turf-pilot@example.invalid");S===404||S===410?await i("cron_drop_sub",{ep:N.endpoint}):S>=200&&S<300?
T++:d.push(`push ${S}`)}catch(S){d.push(`push error ${S.message}`)}}return T};if(x.length&&await q({title:"Turf Pilot",body:"\
Notifications are working.",tag:`test-${Date.now()}`}),w||b.length||p&&M)try{let $=await i("cron_user_data",{uid:l.user_id}),
T=new Set($.notified||[]),N=w||b.length;if(N||!T.has(k)){let S=se($.records||[]);S.settings={...m,...S.settings};let Q=await en(
S.settings),Y=pt(Q.timezone||f),I=Y.slice(0,10),F=p&&+u.slice(11,13)>=(m.waterHour??6),V=F?oe(S,new ot(Q,S.settings,I),I):
[];F&&E.push(k);let lt=[...N?Zt(S,Q,Y):[],...V].filter(W=>!T.has(W.key));for(let W of lt)await q({title:W.title,body:W.body,
tag:W.key})>0&&E.push(W.key);d.push(`${l.user_id}: ${lt.length} reminder(s)`)}w&&(L=u.slice(0,10))}catch($){C=String($.message||
$),d.push(C)}(x.length||b.length||L||C||E.length)&&await i("cron_done",{uid:l.user_id,keys:E,daily:L,req_ids:g.map($=>$.
id),err:C})}return Z({ok:!0,users:c.length,log:d})}Deno.serve(async e=>{if(e.method!=="POST")return Z({error:"POST only"},
405);let t={};try{t=await e.json()}catch{}try{return await sn(t,e)}catch(n){return Z({error:String(n.message||n)},500)}});

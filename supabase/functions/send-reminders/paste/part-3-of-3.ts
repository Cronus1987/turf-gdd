// Turf Pilot send-reminders, PART 3 of 3. Paste parts 1, 2 and 3 one after another.
 to reapply PGR`,`${Math.trunc(f.gddSince)} of ${Math.trunc(f.threshold)} GDD since ${T.pretty(f.last.date)}. Reapply no\
w to avoid rebound growth.`):m>=r.warnPercent&&d(`primo-warn-${f.last.id}${x(f.last.zoneId??0)}`,`${M}PGR reapply coming\
 up`,`${m}% of the interval used (${Math.trunc(f.gddSince)}/${Math.trunc(f.threshold)} GDD). Predicted reapply: ${D}.`),
f.predicted&&f.predicted<=g(o,3)&&(h=!0)}}let b=a.activeDues(w);if(b.some(f=>f.entry.form===ft.LIQUID&&f.date&&f.date<=g(
o,3))&&(l=!0),r.inputNotify)for(let f of b)f.date&&f.date<=o&&d(`input-${f.entry.id}${x(f.entry.zoneId??0)}`,`${M}${f.entry.
product} is due again`,`Last applied ${T.pretty(f.entry.date)} at ${G(f.entry.rate)} ${f.entry.rateUnit}. ${f.basis}.`);
if(r.stressAlerts&&a.hasWeather){let f=g(o,1);for(let m of $.clashes(a,w,$.forecast(a,w.settings))){if(m.day.date!==f||m.
due>g(o,3))continue;let D=m.due===o?"due today":m.due===f?"due tomorrow":`due ${T.pretty(m.due)}`,_=m.nextClear?`wait un\
til ${T.pretty(m.nextClear)}`:"hold off until the forecast clears";(m.day.heat?y:p).push(`${M}${m.what} is ${D}, so ${_}\
.`)}}if(r.mowReminderDays>0){let f=B(w.mows);if(f){let m=dt(f.date,o);m>=r.mowReminderDays&&d(`mow-${f.id}${x(f.zoneId??
0)}`,`${M}Time to mow`,`It's been ${m} days since you mowed at ${G(f.heightMm)} mm.`)}}}if((r.weatherAlerts||y.length||p.
length)&&a.hasWeather){let c=a.day(g(o,1));if(c.src!==O.NORMAL){let w=r.stressAlerts?r.frostC??R.frostC:1,M=x=>x.map(b=>"\
 "+b).join("");c.tMin!=null&&(r.weatherAlerts&&c.tMin<=w||p.length)&&d(`frost-${c.date}`,"Frost likely tomorrow",`Foreca\
st low of ${Math.trunc(c.tMin)}\xB0C. Keep foot and mower traffic off frosted turf until it thaws.${M(p)}`),c.tMax!=null&&
(r.weatherAlerts&&c.tMax>=38||y.length)&&d(`heat-${c.date}`,"Heat stress day tomorrow",`Forecast high of ${Math.trunc(c.
tMax)}\xB0C. Check irrigation and avoid spraying in the heat of the day.${M(y)}`),r.weatherAlerts&&c.rain!=null&&c.rain>=
10&&h&&d(`rain-${c.date}`,"Heavy rain forecast tomorrow",`${Math.trunc(c.rain)} mm forecast. Your PGR reapplication is d\
ue within 3 days, so consider timing it around the rain.`)}}if(r.soilAlerts&&a.hasWeather){let c=a.soilTiming(r.latitude);
c&&c.active&&c.alertKey&&d(c.alertKey,c.title,c.body)}if(r.sprayAlerts&&(h||l)){let c=Wt(jt(t,r,2,n));if(c){let w=h?"PGR":
"your liquid application",M=c.date===o?"Today":"Tomorrow";d(`spray-${c.date}-${c.morning}`,`Good spray window: ${M} ${c.
label}`,`Light wind (${c.maxWind!=null?Math.trunc(c.maxWind):"?"} km/h) and no rain expected. A good time for ${w}.`)}}return i}
var bt="temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration",z=e=>Number(e).toFixed(4);function Mt(e){
let t=e.daily;if(!t)return[];let n=(r,o)=>t[r]?t[r][o]??null:void 0;return t.time.map((r,o)=>{let a={date:r,tMax:t.temperature_2m_max[o],
tMin:t.temperature_2m_min[o],rain:t.precipitation_sum[o],et0:t.et0_fao_evapotranspiration[o]};return t.weather_code?Object.
assign(a,{code:n("weather_code",o),rainProb:n("precipitation_probability_max",o),wind:n("wind_speed_10m_max",o),gust:n("\
wind_gusts_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}):t.wind_speed_10m_max&&Object.assign(a,{wind:n("wind_\
speed_10m_max",o),windDir:n("wind_direction_10m_dominant",o)}),a})}var Jt="weather_code,precipitation_probability_max,wi\
nd_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant";async function Dt(e){let t=await fetch(e);if(!t.ok)throw new Error(
`Weather service error ${t.status}`);return t.json()}async function xt(e,t){let n=await Dt(`https://api.open-meteo.com/v\
1/forecast?latitude=${z(e)}&longitude=${z(t)}&daily=${bt},${Jt}&hourly=soil_temperature_6cm,temperature_2m,relative_humi\
dity_2m,wind_speed_10m,wind_gusts_10m,precipitation_probability,precipitation&wind_speed_unit=kmh&current=temperature_2m\
&past_days=92&forecast_days=16&timezone=auto`),r=Mt(n),o=new Map,a=[],i=n.hourly||{time:[]},d=(n.current&&n.current.time?
n.current.time:H(n.timezone)).slice(0,10),h=g(d,-1),l=g(d,15);i.time.forEach((y,p)=>{let s=i.soil_temperature_6cm[p];if(s!=
null){let w=y.slice(0,10);o.has(w)||o.set(w,[]),o.get(w).push(s)}let c=y.slice(0,10);c>=h&&c<=l&&a.push({time:y,temp:i.temperature_2m[p],
rh:i.relative_humidity_2m[p],wind:i.wind_speed_10m[p],gust:i.wind_gusts_10m[p],rainProb:i.precipitation_probability[p],rain:i.
precipitation[p]})});for(let y of r){let p=o.get(y.date);p&&p.length>=12&&(y.soil=p.reduce((s,c)=>s+c,0)/p.length)}return{
days:r,currentTemp:n.current?n.current.temperature_2m:null,hours:a,timezone:n.timezone,today:d}}var Yt="wind_speed_10m_m\
ax,wind_direction_10m_dominant";async function At(e,t,n,r){let o=await Dt(`https://archive-api.open-meteo.com/v1/archive?latitude=${z(e)}&longitude=${z(
t)}&start_date=${n}&end_date=${r}&daily=${bt},${Yt}&wind_speed_unit=kmh&timezone=auto`);return Mt(o).filter(a=>a.tMax!=null&&
a.tMin!=null)}var St={zone:"zones",product:"products",primo:"primo",mow:"mows",input:"inputs",water:"water"};function $t(e){let t=yt();for(let n of e)n.deleted||(n.kind==="settings"?t.settings={...R,...n.data}:St[n.kind]&&t[St[n.
kind]].push(n.data));return t}var v=new TextEncoder;function j(e){let t=e instanceof Uint8Array?e:new Uint8Array(e),n="";for(let r of t)n+=String.fromCharCode(
r);return btoa(n).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function _t(e){for(e=e.replace(/-/g,"+").replace(
/_/g,"/");e.length%4;)e+="=";let t=atob(e),n=new Uint8Array(t.length);for(let r=0;r<t.length;r++)n[r]=t.charCodeAt(r);return n}
var I=(...e)=>{let t=e.reduce((o,a)=>o+a.length,0),n=new Uint8Array(t),r=0;for(let o of e)n.set(o,r),r+=o.length;return n};
async function U(e,t){let n=await crypto.subtle.importKey("raw",e,{name:"HMAC",hash:"SHA-256"},!1,["sign"]);return new Uint8Array(
await crypto.subtle.sign("HMAC",n,t))}async function Et(){let e=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"\
P-256"},!0,["sign","verify"]),t=new Uint8Array(await crypto.subtle.exportKey("raw",e.publicKey)),n=await crypto.subtle.exportKey(
"jwk",e.privateKey);return{publicKey:j(t),privateJwk:JSON.stringify({kty:n.kty,crv:n.crv,x:n.x,y:n.y,d:n.d})}}async function qt(e,t,n){
let r=new URL(e).origin,o=j(v.encode(JSON.stringify({typ:"JWT",alg:"ES256"}))),a=j(v.encode(JSON.stringify({aud:r,exp:Math.
floor(Date.now()/1e3)+12*3600,sub:n}))),i=await crypto.subtle.importKey("jwk",{...JSON.parse(t.privateJwk),ext:!0},{name:"\
ECDSA",namedCurve:"P-256"},!1,["sign"]),u=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},i,v.encode(
`${o}.${a}`)));return`vapid t=${o}.${a}.${j(u)}, k=${t.publicKey}`}async function Vt(e,t){let n=_t(e.p256dh),r=_t(e.auth),
o=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},!0,["deriveBits"]),a=new Uint8Array(await crypto.subtle.
exportKey("raw",o.publicKey)),i=await crypto.subtle.importKey("raw",n,{name:"ECDH",namedCurve:"P-256"},!1,[]),u=new Uint8Array(
await crypto.subtle.deriveBits({name:"ECDH",public:i},o.privateKey,256)),d=await U(r,u),h=(await U(d,I(v.encode("WebPush\
: info\0"),n,a,new Uint8Array([1])))).slice(0,32),l=crypto.getRandomValues(new Uint8Array(16)),y=await U(l,h),p=(await U(
y,I(v.encode("Content-Encoding: aes128gcm\0"),new Uint8Array([1])))).slice(0,16),s=(await U(y,I(v.encode("Content-Encodi\
ng: nonce\0"),new Uint8Array([1])))).slice(0,12),c=await crypto.subtle.importKey("raw",p,"AES-GCM",!1,["encrypt"]),w=I(typeof t==
"string"?v.encode(t):t,new Uint8Array([2])),M=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:s},c,w)),x=new Uint8Array(
21+a.length);return x.set(l,0),new DataView(x.buffer).setUint32(16,4096),x[20]=a.length,x.set(a,21),I(x,M)}async function kt(e,t,n,r,o=86400){
let a=await Vt({p256dh:e.p256dh,auth:e.auth},JSON.stringify(t)),i=await fetch(e.endpoint,{method:"POST",headers:{Authorization:await qt(
e.endpoint,n,r),TTL:String(o),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",Urgency:"normal"},
body:a});try{await i.text()}catch{}return i.status}function P(e,t=200){return new Response(JSON.stringify(e),{status:t,headers:{"Content-Type":"application/json"}})}async function Zt(e){
let t=await xt(e.latitude,e.longitude),n={latitude:e.latitude,longitude:e.longitude,recent:t.days,hourly:t.hours,archive:[],
timezone:t.timezone};try{n.archive=await At(e.latitude,e.longitude,g(t.today,-3*365),g(t.today,-6))}catch{}return n}var Qt=[
/^fcm\.googleapis\.com$/,/^(web\.push|[a-z0-9-]+\.push)\.apple\.com$/,/^updates\.push\.services\.mozilla\.com$/,/^[a-z0-9.-]+\.notify\.windows\.com$/,
/^android\.googleapis\.com$/];function Xt(e){try{let t=new URL(e);return t.protocol==="https:"&&Qt.some(n=>n.test(t.hostname))}catch{
return!1}}function te(e){try{let t=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");if(t.default)return t.default}catch{}
return Deno.env.get("SUPABASE_ANON_KEY")||e.headers.get("apikey")||""}async function ee(e,t){let{key:n}=e||{},r=(Deno.env.
get("SUPABASE_URL")||"").replace(/\/$/,""),o=te(t);if(typeof n!="string"||n.length<32)return P({error:"forbidden"},403);
if(!r||!o)return P({error:"function is missing SUPABASE_URL or its API key"},500);let a={apikey:o,"Content-Type":"applic\
ation/json"};o.startsWith("sb_")||(a.Authorization=`Bearer ${o}`);let i=async(l,y={})=>{let p=await fetch(`${r}/rest/v1/\
rpc/${l}`,{method:"POST",headers:a,body:JSON.stringify({k:n,...y})}),s=await p.text();if(!p.ok)throw new Error(`${l}: ${p.
status} ${s}`);return s?JSON.parse(s):null},u;try{u=await i("cron_vapid")}catch(l){if(/forbidden/.test(l.message))return P(
{error:"forbidden"},403);throw l}if(!u||!u.publicKey||!u.privateJwk){let l=await Et();u=await i("cron_vapid",{pub:l.publicKey,
priv:l.privateJwk})}let d=await i("cron_jobs")||[],h=[];for(let l of d){let y=l.subs||[];if(!y.length)continue;let p={...R,
...l.settings||{}},s=y.find(A=>A.tz)?.tz||"Australia/Sydney",c=H(s),w=l.requests||[],M=w.filter(A=>A.kind==="test"),x=w.
filter(A=>A.kind==="check"),b=l.last_daily!==c.slice(0,10)&&+c.slice(11,13)>=p.notifyHour,f=[],m=null,D=null,_=async A=>{
let N=0;for(let C of y){if(!Xt(C.endpoint)){await i("cron_drop_sub",{ep:C.endpoint}),h.push("dropped non-push endpoint");
continue}try{let E=await kt(C,A,u,C.origin||"mailto:turf-pilot@example.invalid");E===404||E===410?await i("cron_drop_sub",
{ep:C.endpoint}):E>=200&&E<300?N++:h.push(`push ${E}`)}catch(E){h.push(`push error ${E.message}`)}}return N};if(M.length&&
await _({title:"Turf Pilot",body:"Notifications are working.",tag:`test-${Date.now()}`}),b||x.length)try{let A=await i("\
cron_user_data",{uid:l.user_id}),N=$t(A.records||[]);N.settings={...p,...N.settings};let C=await Zt(N.settings),E=H(C.timezone||
s),Ct=new Set(A.notified||[]),nt=wt(N,C,E).filter(L=>!Ct.has(L.key));for(let L of nt)await _({title:L.title,body:L.body,
tag:L.key})>0&&f.push(L.key);b&&(D=c.slice(0,10)),h.push(`${l.user_id}: ${nt.length} reminder(s)`)}catch(A){m=String(A.message||
A),h.push(m)}(M.length||x.length||D||m||f.length)&&await i("cron_done",{uid:l.user_id,keys:f,daily:D,req_ids:w.map(A=>A.
id),err:m})}return P({ok:!0,users:d.length,log:h})}Deno.serve(async e=>{if(e.method!=="POST")return P({error:"POST only"},
405);let t={};try{t=await e.json()}catch{}try{return await ee(t,e)}catch(n){return P({error:String(n.message||n)},500)}});
